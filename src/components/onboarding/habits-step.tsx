import type { Habit } from '@shared/playbooks';

import { HABITS } from './onboarding-config';
import { MultiPillStep } from './multi-pill-step';

/** Habits that get in the way (multi-select) */
export function HabitsStep({ value, onChange }: { value: Habit[]; onChange: (v: Habit[]) => void }) {
  return (
    <MultiPillStep title="ob_hab_title" body="ob_hab_body" prefix="habit_" options={HABITS} value={value} onChange={onChange} />
  );
}
