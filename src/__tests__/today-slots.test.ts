import { describe, expect, it } from '@jest/globals';

import { busyKindAt, pullNextIn, todaySlots, type Period, type Task } from '@/lib/tasks';

const task = (o: Partial<Task>): Task => ({
  id: 't1',
  title: 'x',
  note: '',
  start_time: '09:00',
  end_time: '10:00',
  category: 'deep',
  days: [0, 1, 2, 3, 4, 5, 6],
  day: null,
  created_at: '2026-01-01T00:00:00Z',
  period_id: null,
  period_goal_id: null,
  source: 'user',
  remind: false,
  ...o,
});
const settings = { wake: '07:00', bed: '23:00', workBlocks: [] as never[] };
const day = '2026-01-07'; // Wednesday
const at = (h: number, m: number) => new Date(2026, 0, 7, h, m);
const none = new Map<string, Period>();

describe('todaySlots', () => {
  it('nowIndex is null at 23:30 with bed 23:00', () => {
    const r = todaySlots({ day, now: at(23, 30), settings, tasks: [], periods: none });
    expect(r.nowIndex).toBeNull();
  });
  it('nowIndex is the slot index inside waking hours', () => {
    const r = todaySlots({ day, now: at(9, 45), settings, tasks: [], periods: none });
    expect(r.nowIndex).toBe(19);
  });
  it('nowIndex is null when viewing another day', () => {
    const r = todaySlots({ day: '2026-01-08', now: at(9, 45), settings, tasks: [], periods: none });
    expect(r.nowIndex).toBeNull();
  });
  it('a period task outside its dates is not in slots', () => {
    const p: Period = { id: 'p1', seq: 1, title: 'P', start_date: '2026-02-01', end_date: '2026-02-07', money_target: null };
    const r = todaySlots({
      day,
      now: at(8, 0),
      settings,
      tasks: [task({ period_id: 'p1' })],
      periods: new Map([['p1', p]]),
    });
    expect(r.slots.some((s) => s.taskId === 't1')).toBe(false);
  });
  it('a task inside its period is planned', () => {
    const p: Period = { id: 'p1', seq: 1, title: 'P', start_date: '2026-01-01', end_date: '2026-01-31', money_target: null };
    const r = todaySlots({ day, now: at(8, 0), settings, tasks: [task({ period_id: 'p1' })], periods: new Map([['p1', p]]) });
    expect(r.slots.filter((s) => s.taskId === 't1').map((s) => s.index)).toEqual([18, 19]);
  });
  it('wake 08:00 / bed 01:00 puts slot 0 after slot 47', () => {
    const r = todaySlots({ day, now: at(0, 15), settings: { ...settings, wake: '08:00', bed: '01:00' }, tasks: [], periods: none });
    const idx = r.slots.map((s) => s.index);
    expect(idx.indexOf(0)).toBeGreaterThan(idx.indexOf(47));
    expect(r.nowIndex).toBe(0);
  });
});

describe('busyKindAt', () => {
  it('names the block kind covering a slot', () => {
    const blocks = [{ days: [3], start: '09:00', end: '12:00', kind: 'study' as const }];
    expect(busyKindAt(blocks, 3, 20)).toBe('study');
    expect(busyKindAt(blocks, 3, 30)).toBeNull();
    expect(busyKindAt(blocks, 2, 20)).toBeNull();
  });
});

describe('pullNextIn', () => {
  const tasks = [
    task({ id: 'a', start_time: '08:00', end_time: '08:30' }),
    task({ id: 'b', start_time: '14:00', end_time: '15:30' }),
    task({ id: 'c', start_time: '16:00', end_time: '16:30' }),
    task({ id: 'u', start_time: null, end_time: null }),
  ];
  it('moves the next unfinished timed task to the current slot, keeping length', () => {
    const r = pullNextIn(tasks, at(10, 40), () => false);
    expect(r).toEqual({ id: 'b', start_time: '10:30', end_time: '12:00' });
  });
  it('skips done tasks', () => {
    const r = pullNextIn(tasks, at(10, 40), (x) => x.id === 'b');
    expect(r?.id).toBe('c');
  });
  it('returns null when nothing is ahead', () => {
    expect(pullNextIn(tasks, at(20, 0), () => false)).toBeNull();
  });
});
