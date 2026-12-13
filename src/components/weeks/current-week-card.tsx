import { StyleSheet, View } from 'react-native';

import { AppText, Card, Chip, ProgressBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { ROADMAP_START, type Week } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { addDays } from '@/lib/date';
import { useI18n } from '@/lib/i18n';

/** Dark card at the top: the week you're in, its target, this-week and all-12-weeks progress */
export function CurrentWeekCard({
  week,
  focus,
  notStarted,
  start,
  doneThisWeek,
  totalDone,
  total,
}: {
  week: Week;
  /** 0-based index of the week shown */
  focus: number;
  /** true before the roadmap has started */
  notStarted: boolean;
  start: Date;
  doneThisWeek: number;
  totalDone: number;
  total: number;
}) {
  const c = useTheme();
  const { t, short } = useI18n();
  return (
    <Card tone="inverse">
      <View style={styles.head}>
        <Chip
          label={notStarted ? t('starts_on', { date: short(ROADMAP_START) }) : t('week_n', { n: focus + 1 })}
          tone="inverse"
        />
        <AppText variant="caption" color={c.inverseMuted}>
          {short(start)} – {short(addDays(start, 6))}
        </AppText>
      </View>
      <AppText variant="title" color={c.onInverse} style={{ marginTop: Spacing.md }}>
        {week.title}
      </AppText>
      <AppText color={c.inverseMuted} style={{ marginBottom: Spacing.lg }}>
        {t('target', { t: week.target })}
      </AppText>
      <View style={styles.head}>
        <AppText variant="caption" color={c.inverseMuted}>
          {t('this_week')}
        </AppText>
        <AppText variant="label" color={c.onInverse}>
          {doneThisWeek}/{week.tasks.length}
        </AppText>
      </View>
      <ProgressBar value={doneThisWeek / week.tasks.length} color={c.accent} track={c.inverseSoft} />
      <View style={[styles.head, { marginTop: Spacing.md }]}>
        <AppText variant="caption" color={c.inverseMuted}>
          {t('all_12')}
        </AppText>
        <AppText variant="label" color={c.onInverse}>
          {totalDone}/{total}
        </AppText>
      </View>
      <ProgressBar value={totalDone / total} color={c.onInverse} track={c.inverseSoft} height={6} />
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm, marginBottom: 6 },
});
