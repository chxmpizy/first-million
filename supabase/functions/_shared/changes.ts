/**
 * Plan changes the weekly coach proposes and the user applies in one tap.
 * cleanChanges is the gate between the AI's answer and the saved review: anything it can't
 * prove safe (unknown ids, off-grid or out-of-window times, more than 5 changes) is dropped.
 *
 * Imports only its siblings, with `.ts` extensions so Deno can load it.
 */
import type { DraftTask } from './plan.ts';
import type { Category } from './playbooks.ts';
import { busySlots, onGrid, taskSlots, toMin, wakingSlots, type Block, type HHMM } from './slots.ts';

export type PlanChange =
  | { op: 'add_task'; task: DraftTask; reason: string }
  | { op: 'move_task'; taskId: string; start: HHMM; end: HHMM; days: number[]; reason: string }
  | { op: 'remove_task'; taskId: string; reason: string }
  | { op: 'set_goal_target'; goalId: string; target: number; reason: string };

export type ChangeContext = { taskIds: string[]; goalIds: string[]; wake: HHMM; bed: HHMM; blocks: Block[] };

export const MAX_CHANGES = 5;
const CATEGORIES: Category[] = ['deep', 'client', 'work', 'study', 'health', 'life'];
const MAX_TITLE = 200;
const MAX_NOTE = 2000;
const MAX_REASON = 300;
const MAX_TARGET = 1000;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const text = (v: unknown, max: number) => (typeof v === 'string' ? v.trim().slice(0, max) : '');

/** Distinct weekdays 0-6, sorted; null if any entry is bad */
function weekdays(v: unknown): number[] | null {
  if (!Array.isArray(v)) return null;
  if (!v.every((d) => Number.isInteger(d) && d >= 0 && d <= 6)) return null;
  return [...new Set(v as number[])].sort((a, b) => a - b);
}

/** start < end on :00/:30, inside waking hours, and clear of work/study blocks on the given days */
function timesOk(start: unknown, end: unknown, days: number[], ctx: ChangeContext): boolean {
  if (typeof start !== 'string' || typeof end !== 'string' || !TIME_RE.test(start) || !TIME_RE.test(end)) return false;
  if (!onGrid(start) || !onGrid(end) || toMin(end) <= toMin(start)) return false;
  const slots = taskSlots(start, end);
  const waking = new Set(wakingSlots(ctx.wake, ctx.bed));
  if (slots.some((s) => !waking.has(s))) return false;
  return days.every((wd) => {
    const busy = busySlots(ctx.blocks, wd);
    return !slots.some((s) => busy.has(s));
  });
}

function cleanOne(raw: unknown, ctx: ChangeContext): PlanChange | null {
  if (!isObj(raw)) return null;
  const reason = text(raw.reason, MAX_REASON);
  switch (raw.op) {
    case 'add_task': {
      const t = raw.task;
      if (!isObj(t)) return null;
      const title = text(t.title, MAX_TITLE);
      const days = weekdays(t.days);
      if (!title || !days || !days.length) return null;
      if (!CATEGORIES.includes(t.category as Category)) return null;
      if (!timesOk(t.start, t.end, days, ctx)) return null;
      const task: DraftTask = {
        title,
        note: text(t.note, MAX_NOTE),
        category: t.category as Category,
        days,
        start: t.start as HHMM,
        end: t.end as HHMM,
        // the coach links tasks to goals by id elsewhere, never by plan seq
        goalSeq: null,
        remind: t.remind === true,
      };
      return { op: 'add_task', task, reason };
    }
    case 'move_task': {
      if (typeof raw.taskId !== 'string' || !ctx.taskIds.includes(raw.taskId)) return null;
      // empty days = keep the task's days (a one-off keeps its date)
      const days = weekdays(raw.days);
      if (!days || !timesOk(raw.start, raw.end, days, ctx)) return null;
      return { op: 'move_task', taskId: raw.taskId, start: raw.start as HHMM, end: raw.end as HHMM, days, reason };
    }
    case 'remove_task':
      if (typeof raw.taskId !== 'string' || !ctx.taskIds.includes(raw.taskId)) return null;
      return { op: 'remove_task', taskId: raw.taskId, reason };
    case 'set_goal_target':
      if (typeof raw.goalId !== 'string' || !ctx.goalIds.includes(raw.goalId)) return null;
      if (!Number.isInteger(raw.target) || (raw.target as number) < 1 || (raw.target as number) > MAX_TARGET) return null;
      return { op: 'set_goal_target', goalId: raw.goalId, target: raw.target as number, reason };
    default:
      return null;
  }
}

/** The id a change touches; only the first change per task / goal is kept so they can't conflict */
function targetOf(c: PlanChange): string | null {
  if (c.op === 'add_task') return null;
  return c.op === 'set_goal_target' ? `goal:${c.goalId}` : `task:${c.taskId}`;
}

export function cleanChanges(raw: unknown, ctx: ChangeContext): PlanChange[] {
  if (!Array.isArray(raw)) return [];
  const out: PlanChange[] = [];
  const seen = new Set<string>();
  for (const r of raw) {
    if (out.length >= MAX_CHANGES) break;
    const c = cleanOne(r, ctx);
    if (!c) continue;
    const key = targetOf(c);
    if (key) {
      if (seen.has(key)) continue;
      seen.add(key);
    }
    out.push(c);
  }
  return out;
}

type TaskLike = { id: string; title: string; start_time: string | null; end_time: string | null; days: number[]; day: string | null };
type GoalLike = { id: string; target: number };

/** Is this change already reflected in the user's data? (so the review shows it as applied) */
export function changeApplied(c: PlanChange, tasks: TaskLike[], goals: GoalLike[]): boolean {
  switch (c.op) {
    case 'add_task':
      return tasks.some((t) => t.title.trim() === c.task.title.trim());
    case 'remove_task':
      return !tasks.some((t) => t.id === c.taskId);
    case 'set_goal_target':
      return goals.some((g) => g.id === c.goalId && Number(g.target) === c.target);
    case 'move_task': {
      const t = tasks.find((x) => x.id === c.taskId);
      if (!t) return false;
      const sameDays = t.day !== null || !c.days.length || [...t.days].sort().join() === [...c.days].sort().join();
      return t.start_time === c.start && t.end_time === c.end && sameDays;
    }
  }
}

/**
 * JSON schema for the `changes` array in Claude's structured output. Same subset as planJsonSchema:
 * nullables as `anyOf`, no regex `pattern`; limits live in descriptions and cleanChanges re-checks them.
 */
const time = (d: string) => ({ type: 'string', description: `${d}: HH:MM (24-hour) on :00 or :30` });
const reason = { type: 'string', description: 'One sentence: why this change helps the goal.' };
const daysSchema = (d: string) => ({ type: 'array', description: d, items: { type: 'integer', enum: [0, 1, 2, 3, 4, 5, 6] } });

export const changesJsonSchema = {
  type: 'array',
  description: `0–${MAX_CHANGES} concrete changes to the user's plan. Use only task and goal ids you were given.`,
  items: {
    anyOf: [
      {
        type: 'object',
        additionalProperties: false,
        required: ['op', 'task', 'reason'],
        properties: {
          op: { type: 'string', enum: ['add_task'] },
          task: {
            type: 'object',
            additionalProperties: false,
            required: ['title', 'note', 'category', 'days', 'start', 'end', 'goalSeq', 'remind'],
            properties: {
              title: { type: 'string', description: 'Short task title, max 60 characters, starts with a verb.' },
              note: { type: 'string', description: '2-4 short steps, one per line.' },
              category: { type: 'string', enum: CATEGORIES },
              days: daysSchema('Weekdays it repeats on, 0 = Sunday … 6 = Saturday; at least one'),
              start: time('Start'),
              end: time('End, later than start on the same clock day'),
              goalSeq: { anyOf: [{ type: 'integer' }, { type: 'null' }], description: 'Always null' },
              remind: { type: 'boolean' },
            },
          },
          reason,
        },
      },
      {
        type: 'object',
        additionalProperties: false,
        required: ['op', 'taskId', 'start', 'end', 'days', 'reason'],
        properties: {
          op: { type: 'string', enum: ['move_task'] },
          taskId: { type: 'string', description: 'id of one of the user\'s current tasks' },
          start: time('New start'),
          end: time('New end, later than start on the same clock day'),
          days: daysSchema('New weekdays for a repeating task; empty array keeps the current days (and a one-off keeps its date)'),
          reason,
        },
      },
      {
        type: 'object',
        additionalProperties: false,
        required: ['op', 'taskId', 'reason'],
        properties: {
          op: { type: 'string', enum: ['remove_task'] },
          taskId: { type: 'string', description: 'id of one of the user\'s current tasks' },
          reason,
        },
      },
      {
        type: 'object',
        additionalProperties: false,
        required: ['op', 'goalId', 'target', 'reason'],
        properties: {
          op: { type: 'string', enum: ['set_goal_target'] },
          goalId: { type: 'string', description: 'id of one of the active period\'s goals' },
          target: { type: 'integer', description: `New target count, 1–${MAX_TARGET}` },
          reason,
        },
      },
    ],
  },
} as const;
