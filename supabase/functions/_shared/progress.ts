// Progress is computed, never stored. Pure TS with structural types and no imports,
// so the app and the Edge Functions can both use it.

type DateRange = { start_date: string; end_date: string };

export type PeriodStatus = 'upcoming' | 'active' | 'done';

/** today is YYYY-MM-DD; both the start and the end day count as active */
export function periodStatus(p: DateRange, today: string): PeriodStatus {
  if (today < p.start_date) return 'upcoming';
  if (today > p.end_date) return 'done';
  return 'active';
}

/**
 * Count = logs of tasks linked to this goal that fall inside the period, plus the manual
 * adjust, floored at 0. A log's habit_id is the task id.
 */
export function goalProgress(
  g: { id: string; adjust: number; target: number },
  p: DateRange,
  tasks: { id: string; period_goal_id: string | null }[],
  logs: { day: string; habit_id: string }[],
): { count: number; done: boolean } {
  const linked = new Set(tasks.filter((x) => x.period_goal_id === g.id).map((x) => x.id));
  let n = 0;
  for (const l of logs) {
    if (linked.has(l.habit_id) && l.day >= p.start_date && l.day <= p.end_date) n++;
  }
  const count = Math.max(0, n + g.adjust);
  return { count, done: count >= g.target };
}

/** Business income logged inside the period, inclusive of both edge days */
export function periodMoney(entries: { day: string; kind: string; amount: number }[], p: DateRange): number {
  let sum = 0;
  for (const e of entries) {
    if (e.kind === 'biz' && e.day >= p.start_date && e.day <= p.end_date) sum += e.amount;
  }
  return sum;
}
