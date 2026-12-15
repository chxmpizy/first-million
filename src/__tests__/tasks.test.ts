import { describe, expect, it, jest } from '@jest/globals';

import { planModeFrom } from '@/lib/plan-queries';
import { occursOn, snapHalfHour, type Period, type Task } from '@/lib/tasks';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const base: Task = {
  id: 't1',
  title: 'x',
  note: '',
  start_time: '09:00',
  end_time: '09:30',
  category: 'deep',
  days: [0, 1, 2, 3, 4, 5, 6],
  day: null,
  created_at: '2026-01-01T00:00:00Z',
  period_id: null,
  period_goal_id: null,
  source: 'user',
  remind: false,
};
const period: Period = {
  id: 'p1',
  seq: 1,
  title: 'P1',
  start_date: '2026-01-05',
  end_date: '2026-01-11',
  money_target: null,
};
const periods = new Map([[period.id, period]]);

describe('occursOn with periods', () => {
  const task: Task = { ...base, period_id: 'p1' };
  it('is true on the last day of the period', () => {
    expect(occursOn(task, '2026-01-11', periods)).toBe(true);
  });
  it('is true on the first day of the period', () => {
    expect(occursOn(task, '2026-01-05', periods)).toBe(true);
  });
  it('is false the day after the period ends', () => {
    expect(occursOn(task, '2026-01-12', periods)).toBe(false);
  });
  it('is false the day before the period starts', () => {
    expect(occursOn(task, '2026-01-04', periods)).toBe(false);
  });
  it('is false when the period is missing from the map (deleted)', () => {
    expect(occursOn(task, '2026-01-08', new Map())).toBe(false);
  });
  it('is false when no periods map is given at all', () => {
    expect(occursOn(task, '2026-01-08')).toBe(false);
  });
  it('still respects weekdays inside the period', () => {
    // 2026-01-07 is a Wednesday (3)
    expect(occursOn({ ...task, days: [1] }, '2026-01-07', periods)).toBe(false);
    expect(occursOn({ ...task, days: [3] }, '2026-01-07', periods)).toBe(true);
  });
});

describe('occursOn without a period', () => {
  it('behaves as before for weekday tasks', () => {
    expect(occursOn({ ...base, days: [3] }, '2026-01-07')).toBe(true);
    expect(occursOn({ ...base, days: [1] }, '2026-01-07')).toBe(false);
  });
  it('behaves as before for one-off tasks', () => {
    expect(occursOn({ ...base, day: '2026-01-07', days: [] }, '2026-01-07')).toBe(true);
    expect(occursOn({ ...base, day: '2026-01-07', days: [] }, '2026-01-08')).toBe(false);
  });
});

describe('planModeFrom', () => {
  it('keeps retune and defaults everything else to first', () => {
    expect(planModeFrom('retune')).toBe('retune');
    expect(planModeFrom('first')).toBe('first');
    expect(planModeFrom(undefined)).toBe('first');
  });
});

describe('snapHalfHour', () => {
  it('rounds to :00 or :30', () => {
    expect(snapHalfHour('09:14')).toBe('09:00');
    expect(snapHalfHour('09:15')).toBe('09:30');
    expect(snapHalfHour('09:45')).toBe('10:00');
  });
  it('never gives 24:00', () => {
    expect(snapHalfHour('23:45')).toBe('23:30');
    expect(snapHalfHour('23:59')).toBe('23:30');
  });
});
