import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { applyReminders, applyTaskReminders, DEFAULT_REMINDERS, scheduleReviewNotification } from '@/lib/reminders';

type Pending = { identifier: string; content: { data?: { kind?: string } }; trigger?: unknown };
let mockPending: Pending[] = [];
let mockN = 0;
const mockSchedule = jest.fn(async (req: { content: { data?: { kind?: string } }; trigger: unknown }) => {
  const identifier = `id${++mockN}`;
  mockPending.push({ identifier, content: req.content, trigger: req.trigger });
  return identifier;
});

jest.mock('expo-notifications', () => ({
  setNotificationHandler: () => {},
  getAllScheduledNotificationsAsync: async () => mockPending,
  cancelScheduledNotificationAsync: async (id: string) => {
    mockPending = mockPending.filter((p) => p.identifier !== id);
  },
  scheduleNotificationAsync: (req: never) => mockSchedule(req),
  setNotificationChannelAsync: async () => {},
  getPermissionsAsync: async () => ({ granted: true }),
  requestPermissionsAsync: async () => ({ granted: true }),
  SchedulableTriggerInputTypes: { DAILY: 'daily', DATE: 'date', WEEKLY: 'weekly' },
  AndroidImportance: { DEFAULT: 3 },
}));
jest.mock('@/lib/storage-polyfill', () => ({}));

const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
});

const text = {
  morning: { title: 'm', body: 'm' },
  day: { title: 'd', body: 'd' },
  evening: { title: 'e', body: 'e' },
};
const kinds = () => mockPending.map((p) => p.content.data?.kind ?? 'daily').sort();

beforeEach(() => {
  mockPending = [];
  mockN = 0;
  mockSchedule.mockClear();
});

describe('review notification', () => {
  it('schedules a weekly 19:00 trigger; Sunday (0) is weekday 1', async () => {
    await scheduleReviewNotification(0, { title: 'T', body: 'B' });
    expect(mockPending).toHaveLength(1);
    expect(mockPending[0].trigger).toMatchObject({ type: 'weekly', weekday: 1, hour: 19, minute: 0 });
    expect(mockPending[0].content.data).toEqual({ kind: 'review' });
    await scheduleReviewNotification(6, { title: 'T', body: 'B' });
    expect(mockPending).toHaveLength(1);
    expect(mockPending[0].trigger).toMatchObject({ weekday: 7 });
  });

  it('coexists with daily and task reminders', async () => {
    await scheduleReviewNotification(0, { title: 'T', body: 'B' });
    await applyReminders(DEFAULT_REMINDERS, text);
    expect(kinds()).toEqual(['daily', 'daily', 'daily', 'review']);
    await applyTaskReminders({
      tasks: [
        {
          id: 't1', title: 'x', note: '', start_time: '23:30', end_time: '23:59', category: 'deep',
          days: [0, 1, 2, 3, 4, 5, 6], day: null, created_at: '', period_id: null, period_goal_id: null, source: 'user', remind: true,
        },
      ],
      periods: new Map(),
      wake: '07:00',
      bed: '23:59',
      now: new Date(2026, 0, 5, 6, 0),
    });
    expect(kinds()).toContain('task');
    expect(kinds().filter((k) => k === 'review')).toHaveLength(1);
    // rescheduling the review keeps the others
    await scheduleReviewNotification(2, { title: 'T', body: 'B' });
    expect(kinds().filter((k) => k === 'review')).toHaveLength(1);
    expect(kinds().filter((k) => k === 'daily')).toHaveLength(3);
    expect(kinds()).toContain('task');
    // daily re-apply keeps task + review
    await applyReminders({ ...DEFAULT_REMINDERS, day: { on: false, h: 12, m: 0 } }, text);
    expect(kinds().filter((k) => k === 'daily')).toHaveLength(2);
    expect(kinds()).toContain('review');
    expect(kinds()).toContain('task');
  });
});
