import type { IconName } from '@/components/ui';
import { CategoryColors } from '@/constants/theme';
import type { Pack } from '@/data/default-tasks';
import { isValidDay, parseDay, toDay } from '@/lib/date';

/** The 6 onboarding steps, in order */
export type Step = 'lang' | 'finish' | 'savings' | 'packs' | 'why' | 'commit';
export const STEPS: Step[] = ['lang', 'finish', 'savings', 'packs', 'why', 'commit'];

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
