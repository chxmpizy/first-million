/**
 * Goals tab: how close you are to 1,000,000 baht.
 *
 * Sections, top to bottom (components in src/components/goals/):
 *   1. SavingsCard        dark card: savings now, % of goal, days left
 *   2. "Milestones" title with the reached count
 *   3. MilestoneCard × N  each milestone with its progress bar
 */
import { Chip, QueryState, Screen, SectionTitle } from '@/components/ui';
import { MilestoneCard, progressOf, SavingsCard } from '@/components/goals';
import { useContent } from '@/data/content';
import { daysBetween, parseDay } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';
import { useChecks, useMoney, useSettings, useToggleCheck } from '@/lib/queries';

export default function GoalsScreen() {
  const { t } = useI18n();
  const { milestones: MILESTONES } = useContent();
  const money = useMoney();
  const settings = useSettings();
  const checks = useChecks();
  const toggle = useToggleCheck();
  const f = computeFigures(money.data);
  const deadline = settings.data?.deadline;
  const daysLeft = deadline ? Math.max(0, daysBetween(new Date(), parseDay(deadline))) : null;
  const reachedCount = MILESTONES.filter((m) => progressOf(m, f, !!checks.data?.[m.id]).value >= 1).length;

  return (
    <Screen title={t('goals_title')} subtitle={t('goals_sub')}>
      <QueryState loading={money.isLoading} error={money.error ?? checks.error} />

      <SavingsCard f={f} daysLeft={daysLeft} />

      <SectionTitle
        title={t('milestones')}
        right={<Chip label={t('reached', { n: reachedCount, t: MILESTONES.length })} tone={reachedCount ? 'success' : 'surface'} />}
      />

      {MILESTONES.map((m, i) => {
        const manualDone = !!checks.data?.[m.id];
        return (
          <MilestoneCard
            key={m.id}
            m={m}
            index={i}
            f={f}
            manualDone={manualDone}
            onToggle={() => toggle.mutate({ id: m.id, done: !manualDone })}
          />
        );
      })}
    </Screen>
  );
}
