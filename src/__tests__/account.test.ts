import { describe, expect, it, jest } from '@jest/globals';

import { subscriptionUrl } from '@/lib/account';
import { settingsPatchToRow } from '@/lib/queries';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));
jest.mock('@/lib/local-data', () => ({ clearLocalUserData: async () => {} }));

describe('subscriptionUrl', () => {
  it("opens the store's own subscription page", () => {
    expect(subscriptionUrl('ios')).toBe('https://apps.apple.com/account/subscriptions');
    expect(subscriptionUrl('android')).toBe('https://play.google.com/store/account/subscriptions');
    expect(subscriptionUrl('web')).toBeNull();
  });
});

describe('settingsPatchToRow', () => {
  it('maps only the given fields to settings columns', () => {
    const row = settingsPatchToRow({ reviewDay: 3 });
    expect(row).toEqual({ review_day: 3, updated_at: expect.any(String) });
  });

  it('maps a profile edit, trimming the name', () => {
    const row = settingsPatchToRow({
      displayName: '  Ann ',
      role: 'student',
      wake: '08:00',
      bed: '01:00',
      workBlocks: [{ days: [1], start: '09:00', end: '12:00', kind: 'study' }],
      skills: ['ai'],
      badHabits: ['lazy'],
    });
    expect(row).toMatchObject({
      display_name: 'Ann',
      role: 'student',
      wake_time: '08:00',
      bed_time: '01:00',
      work_blocks: [{ days: [1], start: '09:00', end: '12:00', kind: 'study' }],
      skills: ['ai'],
      bad_habits: ['lazy'],
    });
    expect(row).not.toHaveProperty('review_day');
  });

  it('a goal date edit writes goal_date and the legacy deadline', () => {
    expect(settingsPatchToRow({ goalDate: '2028-01-01' })).toMatchObject({ goal_date: '2028-01-01', deadline: '2028-01-01' });
  });
});
