import { StyleSheet, View } from 'react-native';

import { AppText, Card, Field, PressableScale, Segmented } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addDays } from '@/lib/date';
import { useI18n } from '@/lib/i18n';

import { FieldError, FieldLabel, QuickPick } from './form-parts';

export type RepeatMode = 'weekly' | 'once';

/** Shown Monday first; values are JS weekdays (0 = Sunday) */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

/** Card 3: "Once" (pick a date) or "Weekly" (pick weekdays, with Every day / Weekdays shortcuts) */
export function RepeatCard({
  mode,
  days,
  date,
  daysError,
  dateError,
  onMode,
  onDays,
  onDate,
}: {
  mode: RepeatMode;
  days: number[];
  date: string;
  daysError: string | null;
  dateError: string | null;
  onMode: (m: RepeatMode) => void;
  onDays: (update: number[] | ((d: number[]) => number[])) => void;
  onDate: (v: string) => void;
}) {
  const c = useTheme();
  const { t, weekday } = useI18n();

  // a Monday, used only to print weekday names
  const monday = addDays(new Date(2024, 0, 1), 0);
  const nameOf = (wd: number) => weekday(addDays(monday, (wd + 6) % 7));

  function toggleDay(wd: number) {
    onDays((d) => (d.includes(wd) ? d.filter((x) => x !== wd) : [...d, wd].sort()));
  }

  return (
    <Card index={2}>
      <FieldLabel text={t('f_repeat')} />
      <Segmented
        options={[
          { value: 'once', label: t('repeat_once') },
          { value: 'weekly', label: t('repeat_weekly') },
        ]}
        value={mode}
        onChange={onMode}
      />
      {mode === 'weekly' ? (
        <>
          <View style={[styles.days, { marginTop: Spacing.md }]}>
            {WEEK_ORDER.map((wd) => {
              const on = days.includes(wd);
              return (
                <PressableScale
                  key={wd}
                  haptic
                  scaleTo={0.9}
                  onPress={() => toggleDay(wd)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  style={[styles.dayBtn, { backgroundColor: on ? c.primary : c.background }]}>
                  <AppText variant="label" color={on ? c.onPrimary : c.textSecondary}>
                    {nameOf(wd)}
                  </AppText>
                </PressableScale>
              );
            })}
          </View>
          <View style={[styles.wrap, { marginTop: Spacing.sm }]}>
            <QuickPick label={t('every_day')} onPress={() => onDays([0, 1, 2, 3, 4, 5, 6])} />
            <QuickPick label={t('weekdays')} onPress={() => onDays([1, 2, 3, 4, 5])} />
          </View>
          <FieldError text={daysError} />
        </>
      ) : (
        <View style={{ marginTop: Spacing.md }}>
          <Field value={date} onChangeText={onDate} placeholder="YYYY-MM-DD" autoCorrect={false} maxLength={10} />
          <FieldError text={dateError} />
        </View>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  days: { flexDirection: 'row', gap: 6 },
  dayBtn: { flex: 1, height: 44, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
});
