import {
  PLAYBOOKS,
  pickPlaybook,
  playbookById,
  type Habit,
  type Playbook,
  type TaskTemplate,
  type Text,
} from '../playbooks';

const HABITS: Habit[] = ['dopamine', 'distraction', 'excuses', 'procrastination', 'lazy', 'confidence'];
const CATEGORIES = ['deep', 'client', 'work', 'study', 'health', 'life'];

/** Every task template in a playbook: period tasks, guardrails and routines */
function allTasks(p: Playbook): TaskTemplate[] {
  return [...p.periods.flatMap((x) => x.tasks), ...HABITS.flatMap((h) => p.guardrails[h] ?? []), ...p.routines];
}

/** Every Text in a playbook */
function allTexts(p: Playbook): Text[] {
  return [
    p.title,
    ...p.principles,
    ...p.periods.flatMap((x) => [x.title, ...x.goals.map((g) => g.title)]),
    ...allTasks(p).flatMap((t) => [t.title, t.note]),
  ];
}

test('playbooks are in the fixed order', () => {
  expect(PLAYBOOKS.map((p) => p.id)).toEqual(['dev_services', 'ai_services', 'content', 'writing', 'service_first']);
});

test('pickPlaybook picks the first playbook that overlaps the skills', () => {
  expect(pickPlaybook(['coding', 'ai']).id).toBe('dev_services');
  expect(pickPlaybook(['ai']).id).toBe('ai_services');
  expect(pickPlaybook(['writing']).id).toBe('writing');
});

test('pickPlaybook falls back to service_first', () => {
  expect(pickPlaybook(['sales']).id).toBe('service_first');
  expect(pickPlaybook([]).id).toBe('service_first');
});

test('playbookById finds by id and returns undefined for unknown', () => {
  expect(playbookById('content')?.id).toBe('content');
  expect(playbookById('nope')).toBeUndefined();
});

describe.each(PLAYBOOKS.map((p) => [p.id, p] as const))('%s', (_id, p) => {
  test('has guardrails for all 6 habits', () => {
    for (const h of HABITS) expect(p.guardrails[h]?.length).toBeGreaterThan(0);
  });

  test('has 5–8 principles and at least one period', () => {
    expect(p.principles.length).toBeGreaterThanOrEqual(5);
    expect(p.principles.length).toBeLessThanOrEqual(8);
    expect(p.periods.length).toBeGreaterThan(0);
  });

  test('every Text has non-empty en and th', () => {
    for (const t of allTexts(p)) {
      expect(t.en.trim()).not.toBe('');
      expect(t.th.trim()).not.toBe('');
    }
  });

  test('moneyShare values sum to at most 1', () => {
    const sum = p.periods.reduce((s, x) => s + x.moneyShare, 0);
    expect(sum).toBeLessThanOrEqual(1);
    for (const x of p.periods) expect(x.moneyShare).toBeGreaterThanOrEqual(0);
  });

  test('every task goal is null or a valid goal index', () => {
    for (const x of p.periods) {
      for (const t of x.tasks) {
        if (t.goal !== null) {
          expect(Number.isInteger(t.goal)).toBe(true);
          expect(t.goal).toBeGreaterThanOrEqual(0);
          expect(t.goal).toBeLessThan(x.goals.length);
        }
      }
    }
  });

  test('task templates have valid minutes, days, category and short titles', () => {
    for (const t of allTasks(p)) {
      expect([30, 60, 90, 120]).toContain(t.minutes);
      expect(CATEGORIES).toContain(t.category);
      expect(t.days.length).toBeGreaterThan(0);
      for (const d of t.days) expect(d >= 0 && d <= 6 && Number.isInteger(d)).toBe(true);
      expect(t.title.en.length).toBeLessThanOrEqual(60);
      expect(t.title.th.length).toBeLessThanOrEqual(60);
    }
  });

  test('periods have positive length and goals positive targets', () => {
    for (const x of p.periods) {
      expect(x.days).toBeGreaterThan(0);
      for (const g of x.goals) expect(g.target).toBeGreaterThan(0);
    }
  });
});
