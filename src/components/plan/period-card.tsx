import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Button, Card, Chip, Field, Icon, ProgressBar } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { baht, parseDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import type { Period, PeriodGoal } from '@/lib/plan-queries';
import type { PeriodStatus } from '@shared/progress';

import { GoalRow } from './goal-row';

/** One period: dates, status, money progress and its goals. Tap the header to open or close. */
export function PeriodCard({
  period,
  status,
  goals,
  progress,
  money,
  open,
  index,
  onToggle,
  onAdjust,
  onSaveGoal,
  onAddGoal,
  onSaveMoneyTarget,
}: {
  period: Period;
  status: PeriodStatus;
  goals: PeriodGoal[];
  progress: Record<string, { count: number; done: boolean }>;
  money: number;
  open: boolean;
  index: number;
  onToggle: () => void;
  onAdjust: (goalId: string, delta: 1 | -1) => void;
  onSaveGoal: (goal: PeriodGoal, title: string, target: number) => void;
  onAddGoal: (title: string, target: number) => void;
  onSaveMoneyTarget: (value: number | null) => void;
}) {
  const c = useTheme();
  const { t, short } = useI18n();
  const [adding, setAdding] = useState(false);
  const [newTitle, setNewTitle] = useState('');
  const [newTarget, setNewTarget] = useState('1');
  const [editMoney, setEditMoney] = useState(false);
  const [moneyText, setMoneyText] = useState(String(period.money_target ?? ''));
  const newTargetNum = Math.floor(Number(newTarget));
  const canAdd = newTitle.trim().length > 0 && Number.isFinite(newTargetNum) && newTargetNum >= 1;
  const moneyNum = Number(moneyText);
  const canSaveMoney = moneyText.trim() === '' || (Number.isFinite(moneyNum) && moneyNum >= 0);

  const tone = status === 'active' ? 'success' : 'surface';
  return (
    <Card index={index}>
      <Pressable accessibilityRole="button" accessibilityState={{ expanded: open }} onPress={onToggle} style={styles.head}>
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{period.title}</AppText>
          <AppText variant="caption">
            {short(parseDay(period.start_date))} – {short(parseDay(period.end_date))}
          </AppText>
        </View>
        <Chip label={t(`period_${status}`)} tone={tone} />
        <Icon name={open ? 'chevronDown' : 'chevronRight'} size={20} color={c.textSecondary} />
      </Pressable>

      {open ? (
        <View style={{ marginTop: Spacing.md, gap: Spacing.sm }}>
          {period.money_target !== null || editMoney ? (
            <View style={{ gap: Spacing.xs }}>
              <View style={styles.line}>
                <AppText variant="caption" style={{ flex: 1 }}>
                  {t('period_money')}
                </AppText>
                {editMoney ? null : (
                  <Pressable accessibilityRole="button" onPress={() => setEditMoney(true)}>
                    <AppText variant="caption" weight="medium">
                      {t('goal_edit')}
                    </AppText>
                  </Pressable>
                )}
              </View>
              {editMoney ? (
                <View style={styles.line}>
                  <Field
                    style={{ flex: 1, minWidth: 0 }}
                    value={moneyText}
                    onChangeText={setMoneyText}
                    keyboardType="number-pad"
                    placeholder={t('goal_target')}
                  />
                  <Button
                    label={t('save')}
                    disabled={!canSaveMoney}
                    onPress={() => {
                      onSaveMoneyTarget(moneyText.trim() === '' ? null : moneyNum);
                      setEditMoney(false);
                    }}
                  />
                </View>
              ) : (
                <>
                  <AppText weight="medium">
                    {baht(money)} / {baht(period.money_target ?? 0)}
                  </AppText>
                  <ProgressBar value={period.money_target ? money / period.money_target : 0} color={c.accent} />
                </>
              )}
            </View>
          ) : (
            <Pressable accessibilityRole="button" onPress={() => setEditMoney(true)}>
              <AppText variant="caption" weight="medium">
                {t('period_money_set')}
              </AppText>
            </Pressable>
          )}

          {goals.map((g) => (
            <GoalRow
              key={g.id}
              goal={g}
              count={progress[g.id]?.count ?? 0}
              done={progress[g.id]?.done ?? false}
              onAdjust={(d) => onAdjust(g.id, d)}
              onSave={(title, target) => onSaveGoal(g, title, target)}
            />
          ))}

          {adding ? (
            <View style={{ gap: Spacing.sm }}>
              <Field value={newTitle} onChangeText={setNewTitle} placeholder={t('goal_title_ph')} />
              <View style={styles.line}>
                <Field
                  style={{ width: 80 }}
                  value={newTarget}
                  onChangeText={setNewTarget}
                  keyboardType="number-pad"
                  placeholder={t('goal_target')}
                />
                <View style={{ flex: 1 }}>
                  <Button
                    label={t('goal_add')}
                    disabled={!canAdd}
                    onPress={() => {
                      onAddGoal(newTitle.trim(), newTargetNum);
                      setNewTitle('');
                      setNewTarget('1');
                      setAdding(false);
                    }}
                  />
                </View>
                <Button label={t('cancel')} kind="secondary" onPress={() => setAdding(false)} />
              </View>
            </View>
          ) : (
            <Button label={t('goal_add')} kind="secondary" icon="plus" onPress={() => setAdding(true)} />
          )}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  line: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
});
