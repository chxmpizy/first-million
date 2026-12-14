import { goalProgress, periodMoney, periodStatus } from '../progress';

const p = { start_date: '2026-12-14', end_date: '2027-01-10' };
const goal = (adjust = 0) => ({ id: 'g1', adjust });
const tasks = [
  { id: 't1', period_goal_id: 'g1' },
  { id: 't2', period_goal_id: 'g1' },
  { id: 't3', period_goal_id: 'g2' },
  { id: 't4', period_goal_id: null },
];

describe('periodStatus', () => {
  it('is active on the start day and the end day', () => {
    expect(periodStatus(p, '2026-12-14')).toBe('active');
    expect(periodStatus(p, '2027-01-10')).toBe('active');
  });
  it('is done the day after the end', () => {
    expect(periodStatus(p, '2027-01-11')).toBe('done');
  });
  it('is upcoming before the start', () => {
    expect(periodStatus(p, '2026-12-13')).toBe('upcoming');
  });
});

describe('goalProgress', () => {
  it('counts only logs of linked tasks inside the period', () => {
    const logs = [
      { day: '2026-12-14', habit_id: 't1' },
      { day: '2026-12-20', habit_id: 't2' },
      { day: '2026-12-20', habit_id: 't3' }, // other goal
      { day: '2026-12-20', habit_id: 't4' }, // no goal
      { day: '2026-12-13', habit_id: 't1' }, // before period
      { day: '2027-01-11', habit_id: 't1' }, // after period
      { day: '2026-12-21', habit_id: 'gone' }, // unknown id
    ];
    expect(goalProgress({ ...goal(), target: 2 }, p, tasks, logs)).toEqual({ count: 2, done: true });
  });
  it('adds adjust and reports done only when count reaches the target', () => {
    const logs = [{ day: '2026-12-14', habit_id: 't1' }];
    expect(goalProgress({ ...goal(2), target: 4 }, p, tasks, logs)).toEqual({ count: 3, done: false });
    expect(goalProgress({ ...goal(3), target: 4 }, p, tasks, logs)).toEqual({ count: 4, done: true });
  });
  it('floors at 0', () => {
    const logs = [{ day: '2026-12-14', habit_id: 't1' }];
    expect(goalProgress({ ...goal(-10), target: 3 }, p, tasks, logs)).toEqual({ count: 0, done: false });
  });
});

describe('periodMoney', () => {
  it('sums biz entries inside the period, both edge days included, ignoring job and nw', () => {
    const entries = [
      { day: '2026-12-14', kind: 'biz', amount: 100 },
      { day: '2027-01-10', kind: 'biz', amount: 50 },
      { day: '2026-12-13', kind: 'biz', amount: 999 },
      { day: '2027-01-11', kind: 'biz', amount: 999 },
      { day: '2026-12-20', kind: 'job', amount: 777 },
      { day: '2026-12-20', kind: 'nw', amount: 555 },
    ];
    expect(periodMoney(entries, p)).toBe(150);
  });
});
