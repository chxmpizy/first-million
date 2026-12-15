import { addDays, parseDay, toDay } from '@/lib/date';
import type { Settings } from '@/lib/queries';
import type { Category } from '@shared/playbooks';
import { buildDay, busySlots, fromMin, slotIndexAt, type Block, type DaySlot } from '@shared/slots';

export type { Category };
export const CATEGORIES: Category[] = ['deep', 'client', 'work', 'study', 'health', 'life'];

export type Task = {
  id: string;
  title: string;
  note: string;
  start_time: string | null;
  end_time: string | null;
  category: Category;
  days: number[];
  day: string | null;
  created_at: string;
  period_id: string | null;
  period_goal_id: string | null;
  source: string;
  remind: boolean;
};
export type TaskInput = Omit<Task, 'id' | 'created_at' | 'period_id' | 'period_goal_id' | 'source' | 'remind'> &
  Partial<Pick<Task, 'period_id' | 'period_goal_id' | 'source' | 'remind'>>;

export type Period = {
  id: string;
  seq: number;
  title: string;
  start_date: string;
  end_date: string;
  money_target: number | null;
};

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Round to the nearest :00 / :30. 23:45 gives 23:30 (never 24:00). Invalid input is returned unchanged. */
export function snapHalfHour(t: string): string {
  if (!TIME_RE.test(t)) return t;
  return fromMin(Math.min(Math.round(toMinutes(t) / 30) * 30, 23 * 60 + 30));
}

/**
 * Does this task happen on the given YYYY-MM-DD?
 * A task that belongs to a period only occurs inside that period's dates; if the period
 * is not in `periods` (deleted, or not loaded yet) it does not occur.
 */
export function occursOn(task: Task, day: string, periods?: Map<string, Period>): boolean {
  if (task.period_id) {
    const p = periods?.get(task.period_id);
    if (!p || day < p.start_date || day > p.end_date) return false;
  }
  if (task.day) return task.day === day;
  return task.days.includes(parseDay(day).getDay());
}

export function durationMin(task: Task): number {
  if (!task.start_time || !task.end_time) return 0;
  return Math.max(0, toMinutes(task.end_time) - toMinutes(task.start_time));
}

export type DayPart = 'morning' | 'afternoon' | 'evening' | 'anytime';
export function partOf(task: Task): DayPart {
  if (!task.start_time) return 'anytime';
  const m = toMinutes(task.start_time);
  if (m < 12 * 60) return 'morning';
  if (m < 17 * 60) return 'afternoon';
  return 'evening';
}

/** Timed tasks first by start time, then untimed by creation */
export function sortTasks(a: Task, b: Task): number {
  if (a.start_time && b.start_time) return a.start_time.localeCompare(b.start_time) || a.created_at.localeCompare(b.created_at);
  if (a.start_time) return -1;
  if (b.start_time) return 1;
  return a.created_at.localeCompare(b.created_at);
}

/** Lines of the note, used as steps */
export const stepsOf = (note: string) => note.split('\n').map((s) => s.trim()).filter(Boolean);

/**
 * The date Today shows. When the waking day wraps past midnight (bed earlier than wake, e.g. wake
 * 08:00, bed 01:00) and the clock is before bed, the user's day is still the previous calendar date.
 * From bed time on (the gap before wake) it is the new date.
 */
export function todayDate(now: Date, s: Pick<Settings, 'wake' | 'bed'>): string {
  const hm = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return s.bed < s.wake && hm < s.bed ? toDay(addDays(now, -1)) : toDay(now);
}

/**
 * The selected day as 30-minute slots, in waking order (so with bed after midnight the
 * 00:00-bed slots come last). `nowIndex` is the slot index (0-47) of `now`, or null when
 * `day` is not today or `now` is outside waking hours.
 */
export function todaySlots(a: {
  day: string;
  now: Date;
  settings: Pick<Settings, 'wake' | 'bed' | 'workBlocks'>;
  tasks: Task[];
  periods: Map<string, Period>;
}): { slots: DaySlot[]; nowIndex: number | null } {
  const weekday = parseDay(a.day).getDay();
  const slots = buildDay({
    wake: a.settings.wake,
    bed: a.settings.bed,
    blocks: a.settings.workBlocks,
    weekday,
    tasks: a.tasks.filter((x) => occursOn(x, a.day, a.periods)),
  });
  const idx = slotIndexAt(a.now);
  const isToday = todayDate(a.now, a.settings) === a.day;
  return { slots, nowIndex: isToday && slots.some((s) => s.index === idx) ? idx : null };
}

/** Kind of the work/study block covering a slot on a weekday, or null */
export function busyKindAt(blocks: Block[], weekday: number, index: number): 'work' | 'study' | null {
  for (const b of blocks) {
    if (busySlots([b], weekday).has(index)) return b.kind;
  }
  return null;
}

/**
 * "Pull next task in": the next unfinished timed one-off task (dated, not recurring) that starts after the current
 * slot, moved to start at the current slot with the same length.
 */
export function pullNextIn(
  tasks: Task[],
  now: Date,
  isDone: (task: Task) => boolean,
): { id: string; start_time: string; end_time: string } | null {
  const slotStart = slotIndexAt(now) * 30;
  const next = tasks
    .filter((x) => {
      if (!x.day || !x.start_time || !x.end_time || isDone(x)) return false; // one-off tasks only
      const len = toMinutes(x.end_time) - toMinutes(x.start_time);
      return toMinutes(x.start_time) > slotStart && len > 0 && slotStart + len <= 24 * 60;
    })
    .sort((x, y) => toMinutes(x.start_time!) - toMinutes(y.start_time!))[0];
  if (!next) return null;
  const len = toMinutes(next.end_time!) - toMinutes(next.start_time!);
  return { id: next.id, start_time: fromMin(slotStart), end_time: fromMin(slotStart + len) };
}
