import { StyleSheet, View } from 'react-native';

import { AppText, Card, Chip, ProgressBar, Stat } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { GOAL } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { baht } from '@/lib/date';
import type { Figures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';

/** Dark card: savings now vs the 1M goal, with days left, business total and this month */
export function SavingsCard({ f, daysLeft }: { f: Figures; daysLeft: number | null }) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Card tone="inverse">
      <View style={styles.head}>
        <AppText variant="caption" color={c.inverseMuted}>
          {t('savings_now')}
          {f.netWorthIsDefault ? t('starting_value') : ''}
        </AppText>
        <Chip label={`${((f.netWorth / GOAL) * 100).toFixed(1)}%`} tone="inverse" />
      </View>
      <AppText variant="number" color={c.onInverse}>
        {baht(f.netWorth)}
      </AppText>
      <AppText variant="caption" color={c.inverseMuted} style={{ marginBottom: Spacing.md }}>
        {t('of_goal', { goal: baht(GOAL) })}
      </AppText>
      <ProgressBar value={f.netWorth / GOAL} color={c.accent} track={c.inverseSoft} height={12} />
      <View style={[styles.stats, { borderTopColor: c.inverseSoft }]}>
        <Stat
          label={t('days_left')}
          value={daysLeft === null ? '–' : daysLeft.toLocaleString('en-US')}
          color={c.onInverse}
          sub={c.inverseMuted}
        />
        <Stat label={t('biz_total')} value={baht(f.bizTotal)} color={c.onInverse} sub={c.inverseMuted} />
        <Stat label={t('this_month')} value={baht(f.thisMonth)} color={c.onInverse} sub={c.inverseMuted} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  stats: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg, paddingTop: Spacing.lg, borderTopWidth: StyleSheet.hairlineWidth },
});
