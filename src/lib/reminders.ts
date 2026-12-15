import './storage-polyfill';

import * as Notifications from 'expo-notifications';
import { AndroidImportance } from 'expo-notifications';
import { Platform } from 'react-native';

import { REVIEW_HOUR } from '@/lib/auto-review';
import { reminderDates } from '@/lib/reminder-dates';
import type { Period, Task } from '@/lib/tasks';
import type { HHMM } from '@shared/slots';

export { reminderDates } from '@/lib/reminder-dates';

/**
 * Daily reminders (morning / during the day / evening).
 * Times are saved on this device and scheduled as local notifications, so no server is involved.
 */
export type ReminderSlot = 'morning' | 'day' | 'evening';
export type Reminder = { on: boolean; h: number; m: number };
export type Reminders = Record<ReminderSlot, Reminder>;

export const SLOTS: ReminderSlot[] = ['morning', 'day', 'evening'];
export const DEFAULT_REMINDERS: Reminders = {
  morning: { on: true, h: 7, m: 0 },
  day: { on: true, h: 12, m: 30 },
  evening: { on: true, h: 21, m: 0 },
};

const KEY = 'fm.reminders';
const CHANNEL = 'reminders';

export function loadReminders(): Reminders {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? { ...DEFAULT_REMINDERS, ...(JSON.parse(raw) as Partial<Reminders>) } : DEFAULT_REMINDERS;
  } catch {
    return DEFAULT_REMINDERS;
  }
}

/** 7, 5 → "07:05" */
export function hhmm(h: number, m: number) {
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Notification title + body per slot, in the app's language */
export function reminderText(
  t: (key: `notif_${ReminderSlot}_${'t' | 'b'}`) => string,
): Record<ReminderSlot, { title: string; body: string }> {
  return Object.fromEntries(SLOTS.map((s) => [s, { title: t(`notif_${s}_t`), body: t(`notif_${s}_b`) }])) as Record<
    ReminderSlot,
    { title: string; body: string }
  >;
}

// show reminders as banners even while the app is open
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}

async function ensureChannel() {
  if (Platform.OS !== 'android') return;
  await Notifications.setNotificationChannelAsync(CHANNEL, {
    name: 'Daily reminders',
    importance: AndroidImportance.DEFAULT,
  });
}

/**
 * Save the times and (re)schedule the notifications.
 * Asks for permission only when at least one reminder is on.
 */
export async function applyReminders(
  r: Reminders,
  text: Record<ReminderSlot, { title: string; body: string }>,
): Promise<'ok' | 'denied' | 'unsupported'> {
  try {
    localStorage.setItem(KEY, JSON.stringify(r));
  } catch {
    /* times won't be remembered */
  }
  if (Platform.OS === 'web') return 'unsupported';

  // cancel the daily reminders only; per-task ('task') and weekly review ('review') notifications
  // are managed by applyTaskReminders / scheduleReviewNotification
  const pending = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(
    pending
      .filter((n) => n.content.data?.kind !== 'task' && n.content.data?.kind !== 'review')
      .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
  );
  const active = SLOTS.filter((s) => r[s].on);
  if (!active.length) return 'ok';

  const current = await Notifications.getPermissionsAsync();
  const perm = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';

  await ensureChannel();
  for (const s of active) {
    await Notifications.scheduleNotificationAsync({
      content: text[s],
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r[s].h, minute: r[s].m, channelId: CHANNEL },
    });
  }
  return 'ok';
}

/** Ask for notification permission if not granted yet. Returns whether reminders can fire. */
export async function ensureNotificationPermission(): Promise<boolean> {
  if (Platform.OS === 'web') return false;
  try {
    const current = await Notifications.getPermissionsAsync();
    if (current.granted) return true;
    return (await Notifications.requestPermissionsAsync()).granted;
  } catch {
    return false;
  }
}

// runs are chained so two quick saves never interleave their cancel + schedule steps
let taskRemindersRun: Promise<unknown> = Promise.resolve();

/**
 * Replace all per-task reminders: cancel the previous ones (data.kind = 'task'), then schedule the next 7 days
 * (at most 50). Never asks for permission; if it is not granted nothing is scheduled.
 * The notification shows only the task title.
 */
export function applyTaskReminders(a: {
  tasks: Task[];
  periods: Map<string, Period>;
  wake: HHMM;
  bed: HHMM;
  now?: Date;
}): Promise<void> {
  const run = async () => {
    if (Platform.OS === 'web') return;
    try {
      const pending = await Notifications.getAllScheduledNotificationsAsync();
      await Promise.all(
        pending
          .filter((n) => n.content.data?.kind === 'task')
          .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
      );
      const dates = reminderDates(a.tasks, a.now ?? new Date(), 7, a.wake, a.bed, a.periods);
      if (!dates.length) return;
      if (!(await Notifications.getPermissionsAsync()).granted) return;
      await ensureChannel();
      const byId = new Map(a.tasks.map((x) => [x.id, x]));
      for (const d of dates) {
        await Notifications.scheduleNotificationAsync({
          content: { title: byId.get(d.taskId)?.title ?? '', data: { kind: 'task', taskId: d.taskId } },
          trigger: { type: Notifications.SchedulableTriggerInputTypes.DATE, date: d.at, channelId: CHANNEL },
        });
      }
    } catch {
      /* reminders are best effort */
    }
  };
  taskRemindersRun = taskRemindersRun.then(run, run);
  return taskRemindersRun as Promise<void>;
}

/**
 * Replace the weekly review notification (data.kind = 'review'): every week at 19:00 on the review day.
 * reviewDay is 0 = Sunday; expo-notifications' WEEKLY weekday is 1 = Sunday, so add 1.
 * Never asks for permission; if it is not granted nothing is scheduled. The text must stay generic
 * (no money figures or personal data). Serialized with the other notification work.
 */
export function scheduleReviewNotification(
  reviewDay: number,
  text: { title: string; body: string },
): Promise<void> {
  const run = async () => {
    if (Platform.OS === 'web') return;
    try {
      const pending = await Notifications.getAllScheduledNotificationsAsync();
      await Promise.all(
        pending
          .filter((n) => n.content.data?.kind === 'review')
          .map((n) => Notifications.cancelScheduledNotificationAsync(n.identifier)),
      );
      if (!(await Notifications.getPermissionsAsync()).granted) return;
      await ensureChannel();
      await Notifications.scheduleNotificationAsync({
        content: { title: text.title, body: text.body, data: { kind: 'review' } },
        trigger: {
          type: Notifications.SchedulableTriggerInputTypes.WEEKLY,
          weekday: reviewDay + 1,
          hour: REVIEW_HOUR,
          minute: 0,
          channelId: CHANNEL,
        },
      });
    } catch {
      /* best effort */
    }
  };
  taskRemindersRun = taskRemindersRun.then(run, run);
  return taskRemindersRun as Promise<void>;
}

/**
 * Sign-out / account deletion: cancel every scheduled notification (daily reminders and task
 * reminders, which carry task titles) and forget the reminder times. Queued behind any running
 * applyTaskReminders so a late run can't schedule again afterwards. Never throws.
 */
export function clearAllReminders(): Promise<void> {
  const run = async () => {
    try {
      localStorage.removeItem(KEY);
    } catch {
      /* nothing stored */
    }
    if (Platform.OS === 'web') return;
    try {
      await Notifications.cancelAllScheduledNotificationsAsync();
    } catch {
      /* best effort */
    }
  };
  taskRemindersRun = taskRemindersRun.then(run, run);
  return taskRemindersRun as Promise<void>;
}
