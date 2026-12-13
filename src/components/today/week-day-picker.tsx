import { StyleSheet, View } from 'react-native';

import { AppText, PressableScale } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';

/** Row of 7 pills (Mon–Sun). Dot = every task done that day, or marks today */
export function WeekDayPicker({
  week,
  selected,
  today,
  isComplete,
  onSelect,
}: {
  week: Date[];
  selected: string;
  today: string;
  isComplete: (day: string) => boolean;
  onSelect: (day: string) => void;
}) {
  const c = useTheme();
  const { short, weekday } = useI18n();
  return (
    <View style={styles.week}>
      {week.map((d) => {
        const key = toDay(d);
        const on = key === selected;
        const future = key > today;
        const complete = isComplete(key);
        return (
          <PressableScale
            key={key}
            haptic
            scaleTo={0.92}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            accessibilityLabel={short(d)}
            onPress={() => onSelect(key)}
            style={[styles.day, { backgroundColor: on ? c.primary : c.surface, opacity: future && !on ? 0.6 : 1 }]}>
            <AppText variant="caption" color={on ? c.onPrimary : c.textSecondary}>
              {weekday(d)}
            </AppText>
            <AppText variant="heading" color={on ? c.onPrimary : c.text}>
              {d.getDate()}
            </AppText>
            <View
              style={[
                styles.dot,
                { backgroundColor: complete ? c.accent : key === today && !on ? c.text : 'transparent' },
              ]}
            />
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  week: { flexDirection: 'row', gap: 6, marginBottom: Spacing.lg },
  day: { flex: 1, height: 78, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
});
