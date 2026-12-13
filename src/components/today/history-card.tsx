import { StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

export type DayBar = { day: string; ratio: number };

/** Dark card: completion bars for the last N days, average %, and the streak */
export function HistoryCard({
  bars,
  rate,
  streak,
  selected,
  from,
  to,
}: {
  bars: DayBar[];
  rate: number;
  streak: number;
  selected: string;
  from: Date;
  to: Date;
}) {
  const c = useTheme();
  const { t, short } = useI18n();
  return (
    <Card tone="inverse" index={3}>
      <View style={styles.cardHead}>
        <View style={{ flex: 1 }}>
          <AppText variant="heading" color={c.onInverse}>
            {t('overview', { n: bars.length })}
          </AppText>
          <AppText variant="caption" color={c.inverseMuted}>
            {t('overview_sub', { p: Math.round(rate * 100) })}
          </AppText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="title" color={c.onInverse}>
            {streak}
          </AppText>
          <AppText variant="caption" color={c.inverseMuted}>
            {t('streak')}
          </AppText>
        </View>
      </View>
      <View style={styles.bars}>
        {bars.map((b) => (
          <View key={b.day} style={[styles.barTrack, { backgroundColor: c.inverseSoft }]}>
            <View
              style={{
                height: `${Math.max(b.ratio * 100, b.ratio > 0 ? 8 : 0)}%`,
                borderRadius: 99,
                backgroundColor: b.day === selected ? c.onInverse : c.accent,
              }}
            />
          </View>
        ))}
      </View>
      <View style={styles.barLabels}>
        <AppText variant="caption" color={c.inverseMuted}>
          {short(from)}
        </AppText>
        <AppText variant="caption" color={c.inverseMuted}>
          {short(to)}
        </AppText>
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  bars: { flexDirection: 'row', gap: 4, height: 64, alignItems: 'flex-end' },
  barTrack: { flex: 1, height: '100%', borderRadius: 99, justifyContent: 'flex-end', overflow: 'hidden' },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.sm },
});
