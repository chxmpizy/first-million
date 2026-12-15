// Pure: when should each task reminder fire. No expo imports so Jest can test it directly.
import { addDays, parseDay, toDay } from '@/lib/date';
import { occursOn, toMinutes, type Period, type Task } from '@/lib/tasks';
import { type HHMM } from '@shared/slots';

/** iOS keeps at most 64 pending local notifications; the 3 daily ones use 3 of them. */
export const MAX_TASK_REMINDERS = 50;

/**
 * Reminder times for the next `days` days (starting with the calendar day of `from`), earliest first,
 * for tasks with `remind` and a start time. Times already past are skipped.
 * With a wrapped waking window (bed at or before wake, e.g. 08:00-01:00) a start before `wake` is in the
 * after-midnight part of the previous plan day, so it fires on the next calendar date.
 */
export function reminderDates(
  tasks: Task[],
  from: Date,
  days: number,
  wake: HHMM,
  bed: HHMM,
  periods: Map<string, Period>,
): { taskId: string; at: Date }[] {
  const wrapped = toMinutes(bed) <= toMinutes(wake);
  const wakeMin = toMinutes(wake);
  const out: { taskId: string; at: Date }[] = [];
  const first = parseDay(toDay(from));
  for (let i = 0; i < days; i++) {
    const dayDate = addDays(first, i);
    const day = toDay(dayDate);
    for (const task of tasks) {
      if (!task.remind || !task.start_time || !occursOn(task, day, periods)) continue;
      const min = toMinutes(task.start_time);
      const base = wrapped && min < wakeMin ? addDays(dayDate, 1) : dayDate;
      const at = new Date(base.getFullYear(), base.getMonth(), base.getDate(), Math.floor(min / 60), min % 60);
      if (at.getTime() > from.getTime()) out.push({ taskId: task.id, at });
    }
  }
  out.sort((a, b) => a.at.getTime() - b.at.getTime());
  return out.slice(0, MAX_TASK_REMINDERS);
}
