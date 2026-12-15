import { describe, expect, it } from '@jest/globals';

import { reminderDates } from '@/lib/reminder-dates';
import type { Period, Task } from '@/lib/tasks';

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
  remind: true,
};
const none = new Map<string, Period>();

describe('reminderDates', () => {
  it('shifts after-midnight tasks to next date', () => {
    // Monday 2026-01-05, wake 08:00, bed 01:00: the 00:30 slot belongs to Monday's plan day
    const task: Task = { ...base, start_time: '00:30', end_time: '01:00', days: [1] };
    const out = reminderDates([task], new Date(2026, 0, 5, 6, 0), 2, '08:00', '01:00', none);
    expect(out).toHaveLength(1);
    expect(out[0].at).toEqual(new Date(2026, 0, 6, 0, 30));
  });
  it('does not shift tasks in the normal window', () => {
    const task: Task = { ...base, start_time: '09:00', days: [1] };
    const out = reminderDates([task], new Date(2026, 0, 5, 6, 0), 1, '08:00', '01:00', none);
    expect(out[0].at).toEqual(new Date(2026, 0, 5, 9, 0));
  });
  it('skips past times, tasks without remind or start_time', () => {
    const tasks: Task[] = [
      { ...base, id: 'a' },
      { ...base, id: 'b', remind: false },
      { ...base, id: 'c', start_time: null, end_time: null },
    ];
    const out = reminderDates(tasks, new Date(2026, 0, 5, 10, 0), 1, '07:00', '23:00', none);
    expect(out).toHaveLength(0);
  });
  it('caps at 50', () => {
    const tasks: Task[] = Array.from({ length: 20 }, (_, i) => ({ ...base, id: `t${i}`, start_time: '10:00' }));
    const out = reminderDates(tasks, new Date(2026, 0, 5, 6, 0), 7, '07:00', '23:00', none);
    expect(out).toHaveLength(50);
    expect(out[0].at.getTime()).toBeLessThanOrEqual(out[49].at.getTime());
  });
  it('ignores period tasks whose period is missing', () => {
    const out = reminderDates([{ ...base, period_id: 'gone' }], new Date(2026, 0, 5, 6, 0), 3, '07:00', '23:00', none);
    expect(out).toHaveLength(0);
  });
});
