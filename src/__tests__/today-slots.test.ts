import { describe, expect, it } from '@jest/globals';

import { busyKindAt, pullNextIn, todayDate, todaySlots, type Period, type Task } from '@/lib/tasks';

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
    // 00:15 the next calendar morning still belongs to this day
    const r = todaySlots({ day, now: new Date(2026, 0, 8, 0, 15), settings: { ...settings, wake: '08:00', bed: '01:00' }, tasks: [], periods: none });
    const idx = r.slots.map((s) => s.index);
    expect(idx.indexOf(0)).toBeGreaterThan(idx.indexOf(47));
    expect(r.nowIndex).toBe(0);
    // ...and 00:15 on the day itself belongs to the day before
    expect(todaySlots({ day, now: at(0, 15), settings: { ...settings, wake: '08:00', bed: '01:00' }, tasks: [], periods: none }).nowIndex).toBeNull();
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
  const one = { day, days: [] as number[] };
  const tasks = [
    task({ id: 'a', start_time: '08:00', end_time: '08:30', ...one }),
    task({ id: 'r', start_time: '11:00', end_time: '11:30' }), // recurring
    task({ id: 'b', start_time: '14:00', end_time: '15:30', ...one }),
    task({ id: 'c', start_time: '16:00', end_time: '16:30', ...one }),
    task({ id: 'u', start_time: null, end_time: null, ...one }),
  ];
  it('moves the next unfinished one-off task to the current slot, keeping length', () => {
    expect(pullNextIn(tasks, at(10, 40), () => false)).toEqual({ id: 'b', start_time: '10:30', end_time: '12:00' });
  });
  it('skips a recurring task later today and pulls the one-off after it', () => {
    expect(pullNextIn(tasks, at(10, 40), () => false)?.id).toBe('b');
    expect(pullNextIn([tasks[1]], at(10, 40), () => false)).toBeNull();
  });
  it('skips done tasks', () => {
    expect(pullNextIn(tasks, at(10, 40), (x) => x.id === 'b')?.id).toBe('c');
  });
  it('returns null when nothing is ahead', () => {
    expect(pullNextIn(tasks, at(20, 0), () => false)).toBeNull();
  });
  it('never produces an end past 24:00 (guarded; a later start always keeps the end earlier)', () => {
    const late = task({ id: 'x', start_time: '23:30', end_time: '23:59', ...one });
    expect(pullNextIn([late], at(23, 10), () => false)).toEqual({ id: 'x', start_time: '23:00', end_time: '23:29' });
  });
});

describe('todayDate (the date Today shows)', () => {
  const late = { wake: '08:00', bed: '01:00' };
  it('before bed after midnight it is still the previous date', () => {
    expect(todayDate(new Date(2026, 0, 8, 0, 30), late)).toBe('2026-01-07');
    expect(todayDate(new Date(2026, 0, 8, 0, 59), late)).toBe('2026-01-07');
  });
  it('from bed time on (the gap before wake) it is the new date', () => {
    expect(todayDate(new Date(2026, 0, 8, 1, 0), late)).toBe('2026-01-08');
    expect(todayDate(new Date(2026, 0, 8, 7, 0), late)).toBe('2026-01-08');
    expect(todayDate(new Date(2026, 0, 8, 9, 0), late)).toBe('2026-01-08');
  });
  it('without a wrap it is the calendar date', () => {
    expect(todayDate(new Date(2026, 0, 8, 0, 30), { wake: '07:00', bed: '23:00' })).toBe('2026-01-08');
    expect(todayDate(new Date(2026, 0, 8, 23, 30), { wake: '07:00', bed: '23:00' })).toBe('2026-01-08');
  });
  it('crosses month ends', () => {
    expect(todayDate(new Date(2026, 1, 1, 0, 15), late)).toBe('2026-01-31');
  });
});

describe('todaySlots after midnight', () => {
  it('marks now in the 00:00-01:00 slots of the previous date', () => {
    const r = todaySlots({
      day: '2026-01-07',
      now: new Date(2026, 0, 8, 0, 30),
      settings: { wake: '08:00', bed: '01:00', workBlocks: [] },
      tasks: [],
      periods: none,
    });
    expect(r.nowIndex).toBe(1);
  });
});
