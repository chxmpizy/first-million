import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Button, Field, IconButton, ProgressBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import type { PeriodGoal } from '@/lib/plan-queries';

/** One goal: title, count/target with a bar and +/- buttons; edit mode changes the title and target */
export function GoalRow({
  goal,
  count,
  done,
  onAdjust,
  onSave,
}: {
  goal: PeriodGoal;
  count: number;
  done: boolean;
  onAdjust: (delta: 1 | -1) => void;
  onSave: (title: string, target: number) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  const [editing, setEditing] = useState(false);
  const [title, setTitle] = useState(goal.title);
  const [target, setTarget] = useState(String(goal.target));
  const targetNum = Math.floor(Number(target));
  const valid = title.trim().length > 0 && Number.isFinite(targetNum) && targetNum >= 1;

  if (editing) {
    return (
      <View style={styles.row}>
        <Field value={title} onChangeText={setTitle} placeholder={t('goal_title_ph')} />
        <View style={styles.line}>
          <Field
            style={styles.target}
            value={target}
            onChangeText={setTarget}
            keyboardType="number-pad"
            placeholder={t('goal_target')}
          />
          <View style={{ flex: 1 }}>
            <Button
              label={t('save')}
              disabled={!valid}
              onPress={() => {
                onSave(title.trim(), targetNum);
                setEditing(false);
              }}
            />
          </View>
          <IconButton icon="close" label={t('cancel')} onPress={() => setEditing(false)} />
        </View>
      </View>
    );
  }

  return (
    <View style={styles.row}>
      <View style={styles.line}>
        <View style={{ flex: 1 }}>
          <AppText weight="medium">{goal.title}</AppText>
          <AppText variant="caption" color={done ? c.success : undefined}>
            {count}/{goal.target}
          </AppText>
        </View>
        <IconButton icon="minus" label={t('goal_minus')} size={40} onPress={() => count > 0 && onAdjust(-1)} />
        <IconButton icon="plus" label={t('goal_plus')} size={40} onPress={() => onAdjust(1)} />
        <IconButton icon="edit" label={t('goal_edit')} size={40} onPress={() => setEditing(true)} />
      </View>
      <ProgressBar value={goal.target > 0 ? count / goal.target : 0} color={done ? c.success : undefined} />
    </View>
  );
}

const styles = StyleSheet.create({
  row: { gap: Spacing.sm, paddingVertical: Spacing.sm },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  target: { width: 80 },
});
