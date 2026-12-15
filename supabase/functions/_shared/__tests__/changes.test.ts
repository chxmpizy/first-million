import { changeApplied, changesJsonSchema, cleanChanges, type PlanChange } from '../changes';
import type { Block } from '../slots';

const blocks: Block[] = [{ days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00', kind: 'work' }];
const ctx = { taskIds: ['t1', 't2'], goalIds: ['g1'], wake: '07:00', bed: '23:00', blocks };

const task = (over: Record<string, unknown> = {}) => ({
  title: 'DM 5 clients',
  note: 'Pick 5\nSend',
  category: 'client',
  days: [1, 3],
  start: '18:00',
  end: '19:00',
  goalSeq: null,
  remind: false,
  ...over,
});

describe('cleanChanges', () => {
  it('drops move_task with an unknown id and add_task at 09:15', () => {
    const out = cleanChanges(
      [
        { op: 'move_task', taskId: 'nope', start: '18:00', end: '19:00', days: [1], reason: 'x' },
        { op: 'add_task', task: task({ start: '09:15', end: '10:00', days: [0] }), reason: 'x' },
        { op: 'move_task', taskId: 't1', start: '19:00', end: '20:00', days: [2, 4], reason: 'later' },
      ],
      ctx,
    );
    expect(out).toEqual([{ op: 'move_task', taskId: 't1', start: '19:00', end: '20:00', days: [2, 4], reason: 'later' }]);
  });

  it('keeps a valid set_goal_target and caps the list at 5', () => {
    const raw = [
      { op: 'set_goal_target', goalId: 'g1', target: 8, reason: 'more reach-outs' },
      ...Array.from({ length: 6 }, (_, i) => ({ op: 'add_task', task: task({ title: `Task ${i}` }), reason: 'r' })),
    ];
    const out = cleanChanges(raw, ctx);
    expect(out).toHaveLength(5);
    expect(out[0]).toEqual({ op: 'set_goal_target', goalId: 'g1', target: 8, reason: 'more reach-outs' });
  });

  it('drops times outside waking hours or inside a work block, and unknown goals', () => {
    const out = cleanChanges(
      [
        { op: 'add_task', task: task({ start: '06:00', end: '07:00' }), reason: 'early' },
        { op: 'add_task', task: task({ start: '10:00', end: '11:00', days: [1] }), reason: 'at work' },
        { op: 'set_goal_target', goalId: 'g9', target: 3, reason: 'x' },
        { op: 'set_goal_target', goalId: 'g1', target: 0, reason: 'x' },
        { op: 'remove_task', taskId: 't2', reason: 'too much' },
      ],
      ctx,
    );
    expect(out).toEqual([{ op: 'remove_task', taskId: 't2', reason: 'too much' }]);
  });

  it('allows a weekend task during weekday work hours and forces goalSeq null', () => {
    const out = cleanChanges([{ op: 'add_task', task: task({ start: '10:00', end: '11:00', days: [0, 6], goalSeq: 2 }), reason: 'r' }], ctx);
    expect(out).toHaveLength(1);
    expect((out[0] as Extract<PlanChange, { op: 'add_task' }>).task.goalSeq).toBeNull();
  });

  it('keeps only the first change per task or goal', () => {
    const out = cleanChanges(
      [
        { op: 'move_task', taskId: 't1', start: '19:00', end: '20:00', days: [2], reason: 'a' },
        { op: 'remove_task', taskId: 't1', reason: 'b' },
      ],
      ctx,
    );
    expect(out.map((c) => c.op)).toEqual(['move_task']);
  });

  it('returns [] for junk', () => {
    expect(cleanChanges(null, ctx)).toEqual([]);
    expect(cleanChanges([1, 'x', { op: 'explode' }], ctx)).toEqual([]);
  });
});

describe('changeApplied', () => {
  const tasks = [{ id: 't1', title: 'Gym', start_time: '19:00', end_time: '20:00', days: [2, 4], day: null }];
  const goals = [{ id: 'g1', target: 8 }];
  it('detects applied changes from current data', () => {
    expect(changeApplied({ op: 'move_task', taskId: 't1', start: '19:00', end: '20:00', days: [4, 2], reason: '' }, tasks, goals)).toBe(true);
    expect(changeApplied({ op: 'move_task', taskId: 't1', start: '18:00', end: '19:00', days: [2, 4], reason: '' }, tasks, goals)).toBe(false);
    expect(changeApplied({ op: 'remove_task', taskId: 't9', reason: '' }, tasks, goals)).toBe(true);
    expect(changeApplied({ op: 'set_goal_target', goalId: 'g1', target: 8, reason: '' }, tasks, goals)).toBe(true);
    expect(changeApplied({ op: 'add_task', task: { ...task({ title: 'Gym' }), category: 'health' } as never, reason: '' }, tasks, goals)).toBe(true);
  });
});

describe('changesJsonSchema', () => {
  it('uses no regex pattern and no type arrays', () => {
    const s = JSON.stringify(changesJsonSchema);
    expect(s).not.toContain('"pattern"');
    expect(s).not.toMatch(/"type":\[/);
  });
});
