import { describe, expect, it } from '@jest/globals';

import { SKIPPABLE, STEPS, blockError, blocksValid, validateGoalDate } from '@/components/onboarding/onboarding-config';

describe('onboarding config', () => {
  it('every step appears once, language first', () => {
    expect(new Set(STEPS).size).toBe(STEPS.length);
    expect(STEPS[0]).toBe('lang');
  });

  it('paywall is last (it is dropped on replay, and closing it finishes setup)', () => {
    expect(STEPS[STEPS.length - 1]).toBe('paywall');
  });

  it('consent comes before setup can finish (the plan needs it server-side)', () => {
    const consent = STEPS.indexOf('consent');
    expect(consent).toBeGreaterThan(-1);
    expect(consent).toBeLessThan(STEPS.indexOf('paywall'));
    expect(consent).toBeLessThan(STEPS.length - 2); // with the paywall dropped, still before the last step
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

describe('blockError / blocksValid', () => {
  const ok = { days: [1, 2], start: '09:00', end: '17:00', kind: 'work' } as const;
  it('accepts a block with days and end after start', () => {
    expect(blockError({ ...ok, days: [...ok.days] })).toBeNull();
    expect(blocksValid([])).toBe(true);
  });
  it('rejects end at or before start', () => {
    expect(blockError({ ...ok, days: [1], end: '09:00' })).toBe('end_before_start');
    expect(blockError({ ...ok, days: [1], start: '22:00', end: '02:00' })).toBe('end_before_start');
  });
  it('rejects a block with no days', () => {
    expect(blockError({ ...ok, days: [] })).toBe('no_days');
    expect(blocksValid([{ ...ok, days: [1] }, { ...ok, days: [] }])).toBe(false);
  });
});
