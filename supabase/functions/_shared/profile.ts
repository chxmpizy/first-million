/**
 * Builds the PlanProfile the plan generator sees from a `settings` row.
 * Only whitelisted fields are copied, so the name and email never reach the AI; age is an age range only.
 *
 * Imports only its siblings, with `.ts` extensions so Deno can load it.
 */
import type { PlanProfile } from './plan.ts';
import type { Habit, Skill } from './playbooks.ts';
import type { Block } from './slots.ts';

const BANGKOK_OFFSET_MS = 7 * 3_600_000;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const DEFAULT_WAKE = '07:00';
const DEFAULT_BED = '23:00';
const DEFAULT_GOAL = 1_000_000;
const SKILLS: Skill[] = ['ai', 'coding', 'content', 'writing', 'design', 'sales', 'other'];
const HABITS: Habit[] = ['dopamine', 'distraction', 'excuses', 'procrastination', 'lazy', 'confidence'];

/** Today's date in Asia/Bangkok (UTC+7, no daylight saving) as YYYY-MM-DD */
export function bangkokToday(now: Date): string {
  return new Date(now.getTime() + BANGKOK_OFFSET_MS).toISOString().slice(0, 10);
}

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const str = (v: unknown): string | null => (typeof v === 'string' && v.trim() ? v.trim() : null);
const time = (v: unknown, fallback: string) => (typeof v === 'string' && TIME_RE.test(v) ? v : fallback);

function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}

function isDate(v: unknown): v is string {
  return typeof v === 'string' && DATE_RE.test(v) && new Date(`${v}T00:00:00Z`).toISOString().slice(0, 10) === v;
}

function blocks(v: unknown): Block[] {
  if (!Array.isArray(v)) return [];
  return v.flatMap((b): Block[] => {
    if (!isObj(b)) return [];
    const days = b.days;
    const ok =
      Array.isArray(days) &&
      days.every((d) => Number.isInteger(d) && d >= 0 && d <= 6) &&
      typeof b.start === 'string' &&
      TIME_RE.test(b.start) &&
      typeof b.end === 'string' &&
      TIME_RE.test(b.end) &&
      (b.kind === 'work' || b.kind === 'study');
    return ok ? [{ days: days as number[], start: b.start as string, end: b.end as string, kind: b.kind as Block['kind'] }] : [];
  });
}

function pickList<T extends string>(v: unknown, allowed: T[]): T[] {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is T => allowed.includes(x as T)))] : [];
}

/**
 * PlanProfile from a settings row and the latest net-worth balance.
 * Returns null when the profile can't be planned (no valid goal date): the caller answers 400 profile_incomplete.
 */
export function profileFromSettings(
  row: Record<string, unknown> | null,
  balance: number | null,
  lang: PlanProfile['lang'],
): PlanProfile | null {
  if (!row || !isDate(row.goal_date)) return null;
  return {
    lang,
    role: str(row.role),
    ageRange: str(row.age_range),
    monthlyIncome: num(row.monthly_income),
    balance,
    moneyGoal: (num(row.money_goal) ?? 0) > 0 ? (num(row.money_goal) as number) : DEFAULT_GOAL,
    goalDate: row.goal_date,
    wake: time(row.wake_time, DEFAULT_WAKE),
    bed: time(row.bed_time, DEFAULT_BED),
    workBlocks: blocks(row.work_blocks),
    skills: pickList(row.skills, SKILLS),
    badHabits: pickList(row.bad_habits, HABITS),
  };
}
