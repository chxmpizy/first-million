import { parseDay } from '@/lib/date';

export type Category = 'deep' | 'client' | 'work' | 'study' | 'health' | 'life';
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
};
export type TaskInput = Omit<Task, 'id' | 'created_at'>;

export const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

export const toMinutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));

/** Does this task happen on the given YYYY-MM-DD? */
export function occursOn(task: Task, day: string): boolean {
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
