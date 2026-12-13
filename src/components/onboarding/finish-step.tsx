import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';

import { AppText, Card, Field, Icon, IconButton, Segmented } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { parseDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';

import { StepBody } from './step-body';

export type FinishMode = 'age' | 'date';

/** Step 2: the goal deadline, either birthday + target age or a date. Shows the result or an error */
export function FinishStep({
  mode,
  birthday,
  age,
  date,
  deadline,
  daysLeft,
  error,
  onMode,
  onBirthday,
  onAge,
  onDate,
}: {
  mode: FinishMode;
  birthday: string;
  age: number;
  date: string;
  deadline: string | null;
  daysLeft: number | null;
  error: string | null;
  onMode: (m: FinishMode) => void;
  onBirthday: (v: string) => void;
  onAge: (n: number) => void;
  onDate: (v: string) => void;
}) {
  const c = useTheme();
  const { t, long } = useI18n();
  return (
    <StepBody title={t('ob_finish_title')} body={t('ob_finish_body')}>
      <Segmented
        options={[
          { value: 'age', label: t('finish_age') },
          { value: 'date', label: t('finish_date') },
        ]}
        value={mode}
        onChange={onMode}
      />
      <Card style={{ marginTop: Spacing.md }}>
        {mode === 'age' ? (
          <>
            <AppText variant="label" muted style={styles.label}>
              {t('birthday')}
            </AppText>
            <Field value={birthday} onChangeText={onBirthday} placeholder="YYYY-MM-DD" maxLength={10} autoCorrect={false} />
            <AppText variant="label" muted style={[styles.label, { marginTop: Spacing.lg }]}>
              {t('target_age')}
            </AppText>
            <View style={styles.stepper}>
              <IconButton icon="minus" label="-1" onPress={() => onAge(Math.max(16, age - 1))} />
              <AppText variant="number" style={{ minWidth: 70, textAlign: 'center' }}>
                {age}
              </AppText>
              <IconButton icon="plus" label="+1" onPress={() => onAge(Math.min(80, age + 1))} />
            </View>
          </>
        ) : (
          <>
            <AppText variant="label" muted style={styles.label}>
              {t('finish_date_label')}
            </AppText>
            <Field value={date} onChangeText={onDate} placeholder="YYYY-MM-DD" maxLength={10} autoCorrect={false} />
          </>
        )}
      </Card>
      {error ? (
        <AppText color={c.danger}>{error}</AppText>
      ) : deadline && daysLeft !== null ? (
        <Animated.View entering={FadeIn} style={[styles.result, { backgroundColor: c.inverse }]}>
          <Icon name="goals" size={18} color={c.accent} />
          <AppText color={c.onInverse} style={{ flex: 1 }}>
            {t('finish_result', { date: long(parseDay(deadline)), n: daysLeft.toLocaleString('en-US') })}
          </AppText>
        </Animated.View>
      ) : null}
    </StepBody>
  );
}

const styles = StyleSheet.create({
  label: { marginBottom: Spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  result: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.md },
});
