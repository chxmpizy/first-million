import { MILESTONES_EN, PHASES_EN, RULES_EN, WEEKS_EN } from '@/data/roadmap.en';
import { MILESTONES, PHASES, RULES, WEEKS } from '@/data/roadmap';
import { useI18n } from '@/lib/i18n';

const CONTENT = {
  en: { weeks: WEEKS_EN, milestones: MILESTONES_EN, phases: PHASES_EN, rules: RULES_EN },
  th: { weeks: WEEKS, milestones: MILESTONES, phases: PHASES, rules: RULES },
};

/** Roadmap text in the current language */
export function useContent() {
  return CONTENT[useI18n().lang];
}
