import './storage-polyfill';

import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';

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

// show reminders as banners even while the app is open
if (Platform.OS !== 'web') {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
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

  await Notifications.cancelAllScheduledNotificationsAsync();
  const active = SLOTS.filter((s) => r[s].on);
  if (!active.length) return 'ok';

  const current = await Notifications.getPermissionsAsync();
  const perm = current.granted ? current : await Notifications.requestPermissionsAsync();
  if (!perm.granted) return 'denied';

  if (Platform.OS === 'android') {
    await Notifications.setNotificationChannelAsync(CHANNEL, {
      name: 'Daily reminders',
      importance: Notifications.AndroidImportance.DEFAULT,
    });
  }
  for (const s of active) {
    await Notifications.scheduleNotificationAsync({
      content: text[s],
      trigger: { type: Notifications.SchedulableTriggerInputTypes.DAILY, hour: r[s].h, minute: r[s].m, channelId: CHANNEL },
    });
  }
  return 'ok';
}
