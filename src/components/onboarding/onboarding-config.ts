import type { IconName } from '@/components/ui';
import { CategoryColors } from '@/constants/theme';
import type { Pack } from '@/data/default-tasks';
import { isValidDay, parseDay, toDay } from '@/lib/date';

/** Onboarding screens, in order */
export type Step =
  | 'lang'
  | 'focus'
  | 'first'
  | 'age'
  | 'income'
  | 'grow'
  | 'finish'
  | 'savings'
  | 'packs'
  | 'why'
  | 'reminders'
  | 'commit'
  | 'features'
  | 'paywall';

export const STEPS: Step[] = [
  'lang',
  'focus',
  'first',
  'age',
  'income',
  'grow',
  'finish',
  'savings',
  'packs',
  'why',
  'reminders',
  'commit',
  'features',
  'paywall',
];

/** Steps that show "Skip" top-right (skipping clears that answer) */
export const SKIPPABLE: Step[] = ['focus', 'age', 'income', 'savings', 'packs', 'why', 'reminders'];

/** Show the Pro screen at the end of the first run (never on replay). UI only until purchases are wired */
export const SHOW_PAYWALL = true;

export type Plan = 'monthly' | 'yearly';
/** Placeholder prices in baht, change before launch */
export const PAYWALL_PRICES = { monthly: 99, yearly: 790 } as const;

/** "What matters most" answers; the ones in FOCUS_DETAILS show a line when picked */
export const FOCUS = ['save', 'spend', 'income', 'business', 'other'] as const;
export const FOCUS_DETAILS = ['save', 'spend', 'income', 'business'] as const;
export const AGES = ['u18', '18_22', '23_26', '27_34', '35'] as const;
export const INCOMES = ['0', '15', '30', '50', '100', '100p'] as const;

/** Icon and colour for each task pack */
export const PACK_STYLE: Record<Pack, { icon: IconName; color: string }> = {
  morning: { icon: 'sun', color: '#F4E2A6' },
  deep: { icon: 'sparkles', color: CategoryColors.deep },
  client: { icon: 'chat', color: CategoryColors.client },
  classes: { icon: 'book', color: CategoryColors.study },
  health: { icon: 'walk', color: CategoryColors.health },
  evening: { icon: 'moon', color: CategoryColors.life },
  weekend: { icon: 'calendarWeek', color: CategoryColors.work },
};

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
