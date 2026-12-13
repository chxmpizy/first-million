import { StyleSheet, View } from 'react-native';

import { AppText, Card, CheckRow, Chip, Icon, PressableScale, ProgressBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import type { Week } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { addDays } from '@/lib/date';
import { useI18n } from '@/lib/i18n';

/** One week of the roadmap: tap the header to open it and tick off its tasks */
export function WeekCard({
  week,
  index,
  start,
  ids,
  done,
  isOpen,
  isNow,
  onToggleOpen,
  onToggleTask,
}: {
  week: Week;
  index: number;
  start: Date;
  /** saved check id for each task, same order as week.tasks */
  ids: string[];
  done: Record<string, boolean>;
  isOpen: boolean;
  isNow: boolean;
  onToggleOpen: () => void;
  onToggleTask: (id: string, done: boolean) => void;
}) {
  const c = useTheme();
  const { t, short } = useI18n();
  const n = ids.filter((id) => done[id]).length;
  const complete = n === ids.length;
  return (
    <Card index={index} tone={isNow ? 'accent' : 'surface'} style={{ padding: Spacing.lg }}>
      <PressableScale
        onPress={onToggleOpen}
        accessibilityRole="button"
        accessibilityState={{ expanded: isOpen }}
        scaleTo={0.98}
        style={styles.weekRow}>
        <View style={[styles.badge, { backgroundColor: complete ? c.primary : isNow ? c.surface : c.background }]}>
          {complete ? (
            <Icon name="check" size={18} color={c.onPrimary} />
          ) : (
            <AppText weight="medium">{index + 1}</AppText>
          )}
        </View>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="caption">
            {short(start)} – {short(addDays(start, 6))}
            {isNow ? ` · ${t('this_week')}` : ''}
          </AppText>
          <AppText weight="medium" numberOfLines={isOpen ? undefined : 1}>
            {week.title}
          </AppText>
        </View>
        <AppText variant="label" muted>
          {n}/{ids.length}
        </AppText>
        <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
          <Icon name="chevronDown" size={18} color={c.textSecondary} />
        </View>
      </PressableScale>
      <View style={{ marginTop: Spacing.md }}>
        <ProgressBar value={n / ids.length} height={6} track={isNow ? c.surface : c.surfaceMuted} />
      </View>
      {isOpen ? (
        <View style={{ marginTop: Spacing.sm }}>
          <Chip label={t('target', { t: week.target })} tone={isNow ? 'surface' : 'accent'} style={{ marginVertical: Spacing.sm }} />
          {week.tasks.map((title, j) => (
            <CheckRow
              key={ids[j]}
              title={title}
              checked={!!done[ids[j]]}
              onToggle={() => onToggleTask(ids[j], !done[ids[j]])}
              last={j === week.tasks.length - 1}
            />
          ))}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
