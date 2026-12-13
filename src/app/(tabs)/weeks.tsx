/**
 * Weeks tab: the 12-week roadmap checklist.
 *
 * Sections, top to bottom (components in src/components/weeks/):
 *   1. CurrentWeekCard  dark card: this week's title, target and progress
 *   2. "All weeks" title
 *   3. WeekCard × 12    one card per week; tap to open and tick tasks
 */
import { useState } from 'react';

import { AppText, QueryState, Screen, SectionTitle } from '@/components/ui';
import { CurrentWeekCard, WeekCard } from '@/components/weeks';
import { useContent } from '@/data/content';
import { ROADMAP_START, weekTaskId } from '@/data/roadmap';
import { addDays, daysBetween } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { useChecks, useToggleCheck } from '@/lib/queries';

export default function WeeksScreen() {
  const { t } = useI18n();
  const { weeks: WEEKS } = useContent();
  const current = Math.floor(daysBetween(ROADMAP_START, new Date()) / 7);
  const focus = Math.min(Math.max(current, 0), WEEKS.length - 1);
  const [open, setOpen] = useState<number | null>(focus);
  const checks = useChecks();
  const toggle = useToggleCheck();
  const done = checks.data ?? {};

  const idsOf = (i: number) => WEEKS[i].tasks.map((_, j) => weekTaskId(i, j));
  const countOf = (i: number) => idsOf(i).filter((id) => done[id]).length;
  const total = WEEKS.reduce((n, w) => n + w.tasks.length, 0);
  const totalDone = WEEKS.reduce((n, _, i) => n + countOf(i), 0);

  return (
    <Screen title={t('weeks_title')} subtitle={t('weeks_sub')}>
      <CurrentWeekCard
        week={WEEKS[focus]}
        focus={focus}
        notStarted={current < 0}
        start={addDays(ROADMAP_START, focus * 7)}
        doneThisWeek={countOf(focus)}
        totalDone={totalDone}
        total={total}
      />

      <SectionTitle title={t('all_weeks')} right={<AppText variant="caption">{t('tap_to_open')}</AppText>} />
      <QueryState loading={checks.isLoading} error={checks.error} />

      {WEEKS.map((w, i) => (
        <WeekCard
          key={i}
          week={w}
          index={i}
          start={addDays(ROADMAP_START, i * 7)}
          ids={idsOf(i)}
          done={done}
          isOpen={open === i}
          isNow={i === current}
          onToggleOpen={() => setOpen(open === i ? null : i)}
          onToggleTask={(id, value) => toggle.mutate({ id, done: value })}
        />
      ))}
    </Screen>
  );
}
