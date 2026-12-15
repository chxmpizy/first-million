import {
  fallbackPlan,
  planJsonSchema,
  validatePlan,
  type DraftPlan,
  type DraftTask,
  type PlanProfile,
} from '../plan';
import { PLAYBOOKS, type Habit } from '../playbooks';
import { freeSlots, taskSlots } from '../slots';

const TODAY = '2026-12-15'; // a Tuesday
const HABITS: Habit[] = ['dopamine', 'distraction', 'excuses', 'procrastination', 'lazy', 'confidence'];

function addDays(d: string, n: number): string {
  const t = new Date(`${d}T00:00:00Z`);
  t.setUTCDate(t.getUTCDate() + n);
  return t.toISOString().slice(0, 10);
}

function profile(over: Partial<PlanProfile> = {}): PlanProfile {
  return {
    lang: 'en',
    role: null,
    ageRange: '25-34',
    monthlyIncome: null,
    balance: null,
    moneyGoal: 1_000_000,
    goalDate: addDays(TODAY, 89),
    wake: '07:00',
    bed: '23:00',
    workBlocks: [{ days: [1, 2, 3, 4, 5], start: '09:00', end: '17:00', kind: 'work' }],
    skills: ['coding'],
    badHabits: [],
    ...over,
  };
}

function task(over: Partial<DraftTask> = {}): DraftTask {
  return {
    title: 'Ship one thing',
    note: '',
    category: 'deep',
    days: [1, 3],
    start: '18:00',
    end: '19:00',
    goalSeq: 1,
    remind: true,
    ...over,
  };
}

/** Two contiguous periods ending on the profile's goal date */
function plan(p: PlanProfile, tasks: DraftTask[] = [task()]): DraftPlan {
  const mid = addDays(TODAY, 29);
  return {
    periods: [
      {
        seq: 1,
        title: 'Start',
        start: TODAY,
        end: mid,
        moneyTarget: 0,
        goals: [{ seq: 1, title: 'First client', target: 1 }],
        tasks,
      },
      {
        seq: 2,
        title: 'Grow',
        start: addDays(mid, 1),
        end: p.goalDate,
        moneyTarget: 10_000,
        goals: [{ seq: 1, title: 'Three clients', target: 3 }],
        tasks: [],
      },
    ],
  };
}

test('base plan is valid', () => {
  const p = profile();
  expect(validatePlan(plan(p), p, TODAY)).toEqual({ ok: true, plan: plan(p) });
});

test('validatePlan rejects off-grid time', () => {
  const p = profile();
  expect(validatePlan(plan(p, [task({ days: [6], start: '09:15', end: '10:00' })]), p, TODAY).ok).toBe(false);
});

test('validatePlan rejects task inside work block', () => {
  const p = profile();
  expect(validatePlan(plan(p, [task({ days: [2], start: '10:00', end: '11:00' })]), p, TODAY).ok).toBe(false);
  // The same time on a weekend is fine
  expect(validatePlan(plan(p, [task({ days: [0], start: '10:00', end: '11:00' })]), p, TODAY).ok).toBe(true);
});

test('validatePlan rejects overlapping tasks on a shared weekday', () => {
  const p = profile();
  const a = task({ days: [1, 3], start: '18:00', end: '19:00' });
  const b = task({ days: [3, 5], start: '18:30', end: '19:30' });
  expect(validatePlan(plan(p, [a, b]), p, TODAY).ok).toBe(false);
  // No shared weekday: fine
  expect(validatePlan(plan(p, [a, { ...b, days: [5] }]), p, TODAY).ok).toBe(true);
});

test('validatePlan rejects a gap between periods', () => {
  const p = profile();
  const bad = plan(p);
  bad.periods[1].start = addDays(bad.periods[0].end, 2);
  expect(validatePlan(bad, p, TODAY).ok).toBe(false);
});

test('validatePlan rejects first period not starting today', () => {
  const p = profile();
  const bad = plan(p);
  bad.periods[0].start = addDays(TODAY, 1);
  expect(validatePlan(bad, p, TODAY).ok).toBe(false);
});

test('validatePlan rejects last period not ending on goal date', () => {
  const p = profile();
  const bad = plan(p);
  bad.periods[1].end = addDays(p.goalDate, -1);
  expect(validatePlan(bad, p, TODAY).ok).toBe(false);
});

test('validatePlan rejects more than 60% of free slots', () => {
  const p = profile();
  // Monday: 32 waking - 16 work = 16 free, cap floor(16 * 0.6) = 9 slots
  const ten = task({ days: [1], start: '17:00', end: '22:00' }); // 10 slots
  expect(validatePlan(plan(p, [ten]), p, TODAY).ok).toBe(false);
  const nine = task({ days: [1], start: '17:00', end: '21:30' }); // 9 slots
  expect(validatePlan(plan(p, [nine]), p, TODAY).ok).toBe(true);
});

test('validatePlan accepts after-midnight task when bed is 01:00', () => {
  const p = profile({ wake: '08:00', bed: '01:00' });
  expect(validatePlan(plan(p, [task({ days: [2], start: '00:00', end: '00:30' })]), p, TODAY).ok).toBe(true);
  // 01:00–01:30 is after bed
  expect(validatePlan(plan(p, [task({ days: [2], start: '01:00', end: '01:30' })]), p, TODAY).ok).toBe(false);
});

test('validatePlan rejects a task that wraps past midnight', () => {
  const p = profile({ wake: '08:00', bed: '01:00' });
  expect(validatePlan(plan(p, [task({ days: [2], start: '23:30', end: '00:30' })]), p, TODAY).ok).toBe(false);
});

test('validatePlan rejects task outside waking hours', () => {
  const p = profile();
  expect(validatePlan(plan(p, [task({ days: [6], start: '06:00', end: '07:30' })]), p, TODAY).ok).toBe(false);
});

test('validatePlan rejects bad goalSeq, days and goal targets', () => {
  const p = profile();
  expect(validatePlan(plan(p, [task({ goalSeq: 2 })]), p, TODAY).ok).toBe(false);
  expect(validatePlan(plan(p, [task({ days: [] })]), p, TODAY).ok).toBe(false);
  expect(validatePlan(plan(p, [task({ days: [7] })]), p, TODAY).ok).toBe(false);
  const zero = plan(p);
  zero.periods[0].goals[0].target = 0;
  expect(validatePlan(zero, p, TODAY).ok).toBe(false);
  const noGoals = plan(p);
  noGoals.periods[1].goals = [];
  expect(validatePlan(noGoals, p, TODAY).ok).toBe(false);
});

test('validatePlan rejects duplicate period and goal seq', () => {
  const p = profile();
  const dupPeriod = plan(p);
  dupPeriod.periods[1].seq = 1;
  expect(validatePlan(dupPeriod, p, TODAY).ok).toBe(false);
  const dupGoal = plan(p);
  dupGoal.periods[0].goals.push({ seq: 1, title: 'Again', target: 2 });
  expect(validatePlan(dupGoal, p, TODAY).ok).toBe(false);
});

test('validatePlan rejects bad shape and long titles', () => {
  const p = profile();
  expect(validatePlan(null, p, TODAY).ok).toBe(false);
  expect(validatePlan({ periods: 'x' }, p, TODAY).ok).toBe(false);
  expect(validatePlan({ periods: [] }, p, TODAY).ok).toBe(false);
  expect(validatePlan(plan(p, [task({ title: '' })]), p, TODAY).ok).toBe(false);
  expect(validatePlan(plan(p, [task({ title: 'x'.repeat(201) })]), p, TODAY).ok).toBe(false);
  expect(validatePlan(plan(p, [task({ note: 'x'.repeat(2001) })]), p, TODAY).ok).toBe(false);
  expect(validatePlan(plan(p, [task({ category: 'nap' as never })]), p, TODAY).ok).toBe(false);
});

test('fallbackPlan fits periods to the goal date', () => {
  const pb = PLAYBOOKS[0];
  for (const n of [10, 90, 1095]) {
    const p = profile({ goalDate: addDays(TODAY, n) });
    const out = fallbackPlan(p, pb, TODAY);
    expect(out.source).toBe('playbook');
    expect(out.periods[0].start).toBe(TODAY);
    expect(out.periods.at(-1)!.end).toBe(p.goalDate);
    for (let i = 1; i < out.periods.length; i++) {
      expect(out.periods[i].start).toBe(addDays(out.periods[i - 1].end, 1));
    }
    if (n === 10) expect(out.periods).toHaveLength(1);
    expect(validatePlan(out, p, TODAY).ok).toBe(true);
  }
});

test('fallbackPlan passes validatePlan for every playbook and habit set', () => {
  for (const pb of PLAYBOOKS) {
    for (const badHabits of [[], HABITS]) {
      for (const lang of ['en', 'th'] as const) {
        const p = profile({ badHabits, lang });
        const out = fallbackPlan(p, pb, TODAY);
        const check = validatePlan(out, p, TODAY);
        if (!check.ok) throw new Error(`${pb.id} ${badHabits.length}: ${check.errors.join('; ')}`);
        expect(out.periods.some((x) => x.tasks.length > 0)).toBe(true);
      }
    }
  }
});

test('fallbackPlan uses the profile language and money shares', () => {
  const pb = PLAYBOOKS[0];
  const p = profile({ lang: 'th' });
  const out = fallbackPlan(p, pb, TODAY);
  expect(out.periods[0].title).toBe(pb.periods[0].title.th);
  expect(out.periods[0].moneyTarget).toBe(Math.round(pb.periods[0].moneyShare * p.moneyGoal));
});

test('fallbackPlan places tasks on grid, within the load cap, with a reminder each day', () => {
  const p = profile({ badHabits: HABITS });
  const out = fallbackPlan(p, PLAYBOOKS[0], TODAY);
  for (const period of out.periods) {
    for (let wd = 0; wd < 7; wd++) {
      const day = period.tasks.filter((t) => t.days.includes(wd));
      const used = day.reduce((n, t) => n + taskSlots(t.start, t.end).length, 0);
      expect(used).toBeLessThanOrEqual(Math.floor(freeSlots(p.wake, p.bed, p.workBlocks, wd).length * 0.6));
      if (day.length) expect(day.some((t) => t.remind)).toBe(true);
    }
  }
});

test('fallbackPlan with no free slots on a weekday places nothing that day', () => {
  const p = profile({
    workBlocks: [
      { days: [1], start: '07:00', end: '23:00', kind: 'work' },
      { days: [2, 3, 4, 5], start: '09:00', end: '17:00', kind: 'work' },
    ],
  });
  for (const pb of PLAYBOOKS) {
    const out = fallbackPlan(p, pb, TODAY);
    expect(validatePlan(out, p, TODAY).ok).toBe(true);
    for (const period of out.periods) {
      expect(period.tasks.some((t) => t.days.includes(1))).toBe(false);
    }
  }
});

test('fallbackPlan with bed after midnight stays valid', () => {
  const p = profile({ wake: '08:00', bed: '01:00', badHabits: HABITS });
  for (const pb of PLAYBOOKS) {
    const check = validatePlan(fallbackPlan(p, pb, TODAY), p, TODAY);
    if (!check.ok) throw new Error(check.errors.join('; '));
  }
});

test('planJsonSchema describes periods with goals and tasks', () => {
  const s = planJsonSchema as any;
  expect(s.type).toBe('object');
  expect(s.required).toEqual(['periods']);
  const period = s.properties.periods.items;
  expect(period.required).toEqual(
    expect.arrayContaining(['seq', 'title', 'start', 'end', 'moneyTarget', 'goals', 'tasks']),
  );
  expect(period.properties.tasks.items.required).toEqual(
    expect.arrayContaining(['title', 'note', 'category', 'days', 'start', 'end', 'goalSeq', 'remind']),
  );
});

test('planJsonSchema only uses keywords structured outputs accept', () => {
  // Structured outputs: no type arrays (use anyOf), no string/number/array constraints
  const banned = ['pattern', 'minLength', 'maxLength', 'minimum', 'maximum', 'multipleOf', 'minItems', 'maxItems', 'uniqueItems'];
  const walk = (node: unknown, path: string) => {
    if (Array.isArray(node)) return node.forEach((n, i) => walk(n, `${path}[${i}]`));
    if (typeof node !== 'object' || node === null) return;
    const o = node as Record<string, unknown>;
    if ('type' in o) expect([path, typeof o.type]).toEqual([path, 'string']);
    for (const k of banned) expect([path, k in o]).toEqual([path, false]);
    if (o.type === 'object') expect([path, o.additionalProperties]).toEqual([path, false]);
    for (const [k, v] of Object.entries(o)) if (k !== 'enum') walk(v, `${path}.${k}`);
  };
  walk(planJsonSchema, '$');
  const task = (planJsonSchema as any).properties.periods.items.properties.tasks.items.properties;
  expect(task.goalSeq.anyOf).toEqual([{ type: 'integer' }, { type: 'null' }]);
});
