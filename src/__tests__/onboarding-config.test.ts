import { describe, expect, it } from '@jest/globals';

import { SKIPPABLE, STEPS, validateGoalDate } from '@/components/onboarding/onboarding-config';

describe('onboarding config', () => {
  it('STEPS order', () => {
    expect(STEPS).toEqual([
      'lang', 'you', 'focus', 'first', 'age', 'income', 'grow', 'finish', 'savings', 'day',
      'strengths', 'habits', 'why', 'reminders', 'consent', 'commit', 'features', 'paywall',
    ]);
  });

  it('consent can never be skipped', () => {
    expect(SKIPPABLE.includes('consent')).toBe(false);
  });

  it('day, strengths and habits can be skipped', () => {
    for (const s of ['day', 'strengths', 'habits'] as const) expect(SKIPPABLE).toContain(s);
  });

  it('goal date must be after today', () => {
    expect(validateGoalDate('2026-12-15', '2026-12-15')).toBe(false);
    expect(validateGoalDate('2026-12-16', '2026-12-15')).toBe(true);
    expect(validateGoalDate('2026-12-14', '2026-12-15')).toBe(false);
    expect(validateGoalDate('nope', '2026-12-15')).toBe(false);
  });
});
