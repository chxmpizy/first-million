import { isValidDay, parseDay, toDay } from '@/lib/date';
import type { Role } from '@/lib/queries';
import type { Habit, Skill } from '@shared/playbooks';
import type { Block } from '@shared/slots';

/** Onboarding screens, in order */
export type Step =
  | 'lang'
  | 'you'
  | 'focus'
  | 'first'
  | 'age'
  | 'income'
  | 'grow'
  | 'finish'
  | 'savings'
  | 'day'
  | 'strengths'
  | 'habits'
  | 'why'
  | 'reminders'
  | 'consent'
  | 'commit'
  | 'features'
  | 'paywall';

export const STEPS: Step[] = [
  'lang',
  'you',
  'focus',
  'first',
  'age',
  'income',
  'grow',
  'finish',
  'savings',
  'day',
  'strengths',
  'habits',
  'why',
  'reminders',
  'consent',
  'commit',
  'features',
  'paywall',
];

/** Steps that show "Skip" top-right (skipping clears that answer). Consent can never be skipped */
export const SKIPPABLE: Step[] = ['focus', 'age', 'income', 'savings', 'day', 'strengths', 'habits', 'why', 'reminders'];

/** Show the Plus screen at the end of the first run (never on replay). Prices come from the store */
export const SHOW_PAYWALL = true;

export type Plan = 'monthly' | 'yearly';

/** "What matters most" answers; the ones in FOCUS_DETAILS show a line when picked */
export const FOCUS = ['save', 'spend', 'income', 'business', 'other'] as const;
export const FOCUS_DETAILS = ['save', 'spend', 'income', 'business'] as const;
export const AGES = ['u18', '18_22', '23_26', '27_34', '35'] as const;
export const INCOMES = ['0', '15', '30', '50', '100', '100p'] as const;

export const ROLES: Role[] = ['student', 'employee', 'freelancer', 'owner', 'other'];
export const SKILLS: Skill[] = ['ai', 'coding', 'content', 'writing', 'design', 'sales', 'other'];
export const HABITS: Habit[] = ['dopamine', 'distraction', 'excuses', 'procrastination', 'lazy', 'confidence'];

/** Rough monthly income (baht) for each income answer, used only to shape the plan */
export const INCOME_VALUE: Record<(typeof INCOMES)[number], number> = {
  '0': 0,
  '15': 10000,
  '30': 22500,
  '50': 40000,
  '100': 75000,
  '100p': 120000,
};

/** Defaults when the schedule step is skipped */
export const DEFAULT_WAKE = '07:00';
export const DEFAULT_BED = '23:00';
export const MAX_BLOCKS = 3;

/** A goal date is valid only if it is a real date after today (both YYYY-MM-DD) */
export function validateGoalDate(day: string, today: string): boolean {
  return isValidDay(day) && isValidDay(today) && day > today;
}

/** "Why" reasons the user can pick */
export const REASONS = ['family', 'independence', 'freedom', 'security'] as const;

/** birthday + age, keeping month and day (29 Feb falls back to 28 Feb) */
export function finishFrom(birthday: string, age: number): string | null {
  if (!isValidDay(birthday)) return null;
  const b = parseDay(birthday);
  const d = new Date(b.getFullYear() + age, b.getMonth(), b.getDate());
  if (d.getMonth() !== b.getMonth()) d.setDate(0);
  return toDay(d);
}

/** A work / study block needs at least one day and must end after it starts (same day, no midnight crossing) */
export function blockError(b: Block): 'no_days' | 'end_before_start' | null {
  if (!b.days.length) return 'no_days';
  if (b.end <= b.start) return 'end_before_start';
  return null;
}

export const blocksValid = (blocks: Block[]) => blocks.every((b) => blockError(b) === null);
