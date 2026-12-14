import { parseDay } from '@/lib/date';
import type { Category } from '@shared/playbooks';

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
