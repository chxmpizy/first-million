// Parts of the onboarding flow (src/app/onboarding.tsx)
export { FlowHeader } from './flow-header';
export { PillOption, PillButton, Footnote } from './pill';
export { StepBody } from './step-body';
export { LangStep } from './lang-step';
export { ChoiceStep } from './choice-step';
export { InterstitialStep } from './interstitial-step';
export { FinishStep, type FinishMode } from './finish-step';
export { SavingsStep } from './savings-step';
export { YouStep } from './you-step';
export { DayStep } from './day-step';
export { StrengthsStep } from './strengths-step';
export { HabitsStep } from './habits-step';
export { ConsentStep } from './consent-step';
export { WhyStep } from './why-step';
export { RemindersStep, ReminderList } from './reminders-step';
export { TimeWheel } from './time-wheel';
export { CommitStep } from './commit-step';
export { FeaturesStep } from './features-step';
export {
  PaywallStep,
  PaywallPrice,
  PaywallTerms,
  PaywallLinks,
  paywallCta,
  usePaywall,
  type Offer,
} from './paywall-step';
export {
  STEPS,
  SKIPPABLE,
  SHOW_PAYWALL,
  FOCUS,
  FOCUS_DETAILS,
  AGES,
  INCOMES,
  ROLES,
  SKILLS,
  HABITS,
  INCOME_VALUE,
  DEFAULT_WAKE,
  DEFAULT_BED,
  MAX_BLOCKS,
  validateGoalDate,
  blockError,
  blocksValid,
  REASONS,
  finishFrom,
  type Step,
  type Plan,
} from './onboarding-config';
