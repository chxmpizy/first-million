import { StyleSheet, View } from 'react-native';

import { AppText, Card, Stat } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { baht } from '@/lib/date';
import type { Figures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';

/** Dark card: income this month, plus business total, best month and savings */
export function IncomeSummaryCard({ f }: { f: Figures }) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Card tone="inverse">
      <AppText variant="caption" color={c.inverseMuted}>
        {t('income_month')}
      </AppText>
      <AppText variant="number" color={c.onInverse}>
        {baht(f.thisMonth)}
      </AppText>
      <View style={[styles.stats, { borderTopColor: c.inverseSoft }]}>
        <Stat label={t('biz_total')} value={baht(f.bizTotal)} color={c.onInverse} sub={c.inverseMuted} />
        <Stat label={t('best_month')} value={baht(f.bestMonth)} color={c.onInverse} sub={c.inverseMuted} />
        <Stat label={t('savings')} value={baht(f.netWorth)} color={c.onInverse} sub={c.inverseMuted} />
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  stats: {
    flexDirection: 'row',
    gap: Spacing.md,
    marginTop: Spacing.lg,
    paddingTop: Spacing.lg,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
});
