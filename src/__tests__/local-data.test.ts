import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { autoReviewSession } from '@/lib/auto-review';
import { clearLocalUserData } from '@/lib/local-data';
import { loadProfile, saveProfile } from '@/lib/profile';
import { DEFAULT_REMINDERS, loadReminders } from '@/lib/reminders';

const mockCancelAll = jest.fn(async () => {});
const mockGetAll = jest.fn(async () => [] as unknown[]);

jest.mock('expo-notifications', () => ({
  setNotificationHandler: () => {},
  cancelAllScheduledNotificationsAsync: () => mockCancelAll(),
  getAllScheduledNotificationsAsync: () => mockGetAll(),
  cancelScheduledNotificationAsync: async () => {},
  getPermissionsAsync: async () => ({ granted: true }),
  SchedulableTriggerInputTypes: { DAILY: 'daily', DATE: 'date' },
  AndroidImportance: { DEFAULT: 3 },
}));
jest.mock('@/lib/storage-polyfill', () => ({}));

// a plain in-memory localStorage (the app installs expo-sqlite's on device)
const store = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  configurable: true,
  value: {
    getItem: (k: string) => store.get(k) ?? null,
    setItem: (k: string, v: string) => void store.set(k, v),
    removeItem: (k: string) => void store.delete(k),
  },
});


describe('clearLocalUserData', () => {
  beforeEach(() => {
    store.clear();
    mockCancelAll.mockClear();
  });

  it('cancels every scheduled notification (task + daily reminders)', async () => {
    await clearLocalUserData();
    expect(mockCancelAll).toHaveBeenCalledTimes(1);
  });

  it('forgets the setup prefill and reminder times, keeps language and intro', async () => {
    saveProfile({ focus: ['save'], ageRange: '18_22', income: '30' });
    store.set('fm.reminders', JSON.stringify({ morning: { on: false, h: 6, m: 0 } }));
    store.set('fm.lang', 'th');
    store.set('fm.introSeen', '1');
    await clearLocalUserData();
    expect(loadProfile()).toEqual({ focus: [], ageRange: null, income: null });
    expect(loadReminders()).toEqual(DEFAULT_REMINDERS);
    expect(store.get('fm.lang')).toBe('th');
    expect(store.get('fm.introSeen')).toBe('1');
  });

  it('resets the automatic weekly review session state', async () => {
    autoReviewSession.attempted = true;
    autoReviewSession.readyBanner = true;
    await clearLocalUserData();
    expect(autoReviewSession).toEqual({ attempted: false, readyBanner: false });
  });

  it('never throws when notifications fail', async () => {
    mockCancelAll.mockRejectedValueOnce(new Error('no module'));
    await expect(clearLocalUserData()).resolves.toBeUndefined();
  });
});
