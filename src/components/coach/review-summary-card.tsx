import { StyleSheet, View } from 'react-native';

import { AppText, Card, Chip, Stat } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { baht } from '@/lib/date';
import { useI18n, type TKey } from '@/lib/i18n';
import type { CoachReview } from '@/lib/queries';

/** Dark card: pace chip, date, headline, summary, and the savings / to-do numbers */
export function ReviewSummaryCard({ review }: { review: CoachReview }) {
  const c = useTheme();
  const { t, long } = useI18n();
  const { headline, summary } = review.review;
  const s = review.stats.savings;
  const todos = review.stats.todos_last_7_days;
  return (
    <Card tone="inverse">
      <View style={styles.row}>
        {s ? <Chip label={t(`pace_${s.pace}` as TKey)} tone={s.pace === 'on_track' ? 'success' : 'inverse'} /> : null}
        <AppText variant="caption" color={c.inverseMuted} style={{ flex: 1, textAlign: 'right' }}>
          {t('coach_reviewed', { date: long(new Date(review.created_at)) })}
        </AppText>
      </View>
      <AppText variant="heading" color={c.onInverse} style={{ marginTop: Spacing.md }}>
        {headline}
      </AppText>
      <AppText color={c.inverseMuted} style={{ marginTop: Spacing.sm }}>
        {summary}
      </AppText>
      {s ? (
        <View style={[styles.row, { marginTop: Spacing.lg }]}>
          <Stat label={t('coach_saved')} value={baht(s.now_baht)} color={c.onInverse} sub={c.inverseMuted} />
          <Stat label={t('coach_need')} value={baht(s.needed_per_month_baht)} color={c.onInverse} sub={c.inverseMuted} />
          <Stat
            label={t('coach_actual')}
            value={s.actual_per_month_baht === null ? '–' : baht(s.actual_per_month_baht)}
            color={c.onInverse}
            sub={c.inverseMuted}
          />
          {todos && todos.percent !== null ? (
            <Stat label={t('coach_done')} value={`${todos.percent}%`} color={c.onInverse} sub={c.inverseMuted} />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
