import type { Skill } from '@shared/playbooks';

import { SKILLS } from './onboarding-config';
import { MultiPillStep } from './multi-pill-step';

/** Skills the user has or wants to grow (multi-select) */
export function StrengthsStep({ value, onChange }: { value: Skill[]; onChange: (v: Skill[]) => void }) {
  return (
    <MultiPillStep title="ob_str_title" body="ob_str_body" prefix="skill_" options={SKILLS} value={value} onChange={onChange} />
  );
}
