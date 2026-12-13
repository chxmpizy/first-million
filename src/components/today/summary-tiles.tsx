import { StyleSheet, View } from 'react-native';

import { AppText, Card, Icon, ProgressBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { parseDay } from '@/lib/date';
import { formatMinutes, useI18n } from '@/lib/i18n';

/** Two tiles side by side: tasks done (with bar) and focus time (deep + work) */
export function SummaryTiles({
  selected,
  isToday,
  doneCount,
  total,
  focusMin,
}: {
  selected: string;
  isToday: boolean;
  doneCount: number;
  total: number;
  focusMin: number;
}) {
  const c = useTheme();
  const { t, lang, short } = useI18n();
  return (
    <View style={styles.tiles}>
      <Card style={styles.tile} index={1}>
        <View style={[styles.tileIcon, { backgroundColor: c.background }]}>
          <Icon name="check" size={18} />
        </View>
        <AppText variant="caption" style={{ marginTop: Spacing.md }}>
          {isToday ? t('done_today') : t('done_on', { date: short(parseDay(selected)) })}
        </AppText>
        <AppText variant="title">
          {doneCount}
          <AppText variant="body" muted>
            {' '}/ {total}
          </AppText>
        </AppText>
        <View style={{ marginTop: Spacing.sm }}>
          <ProgressBar value={total ? doneCount / total : 0} height={6} />
        </View>
      </Card>
      <Card style={styles.tile} tone="accent" index={2}>
        <View style={[styles.tileIcon, { backgroundColor: c.surface }]}>
          <Icon name="clock" size={18} />
        </View>
        <AppText variant="caption" style={{ marginTop: Spacing.md }}>
          {t('focus_time')}
        </AppText>
        <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit>
          {formatMinutes(focusMin, lang)}
        </AppText>
        <AppText variant="caption">
          {t('cat_deep')} + {t('cat_work').toLowerCase()}
        </AppText>
      </Card>
    </View>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: Spacing.md },
  tile: { flex: 1, minWidth: 0 },
  tileIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
