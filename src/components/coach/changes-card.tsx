import { useEffect, useMemo, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut } from 'react-native-reanimated';

import { AppText, Button, Card, CheckCircle, Icon, PressableScale } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addDays, parseDay } from '@/lib/date';
import { useI18n, type TKey } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useApplyChanges, useGoals } from '@/lib/plan-queries';
import { useTasks } from '@/lib/queries';
import { changeApplied, type PlanChange } from '@shared/changes';

const TOAST_MS = 3000;

/** Weekday names, Monday first: "Mon · Wed" */
function useDays() {
  const { weekday } = useI18n();
  // a Monday, used only to print weekday names
  const monday = new Date(2024, 0, 1);
  return (days: number[]) =>
    [...days]
      .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
      .map((wd) => weekday(addDays(monday, (wd + 6) % 7)))
      .join(' · ');
}

const OP_KEY: Record<PlanChange['op'], TKey> = {
  add_task: 'coach_change_add',
  move_task: 'coach_change_move',
  remove_task: 'coach_change_remove',
  set_goal_target: 'coach_change_goal',
};

/**
 * The plan changes from a review: one row per change (what, when, why) with a checkbox,
 * "Apply all" / "Apply selected", and a short confirmation once they're applied.
 * Changes already in the user's data show as applied and can't be picked again.
 */
export function ChangesCard({ changes }: { changes: PlanChange[] }) {
  const c = useTheme();
  const { t, short } = useI18n();
  const fmtDays = useDays();
  const tasks = useTasks();
  const goals = useGoals();
  const apply = useApplyChanges();
  const loaded = !!tasks.data && !!goals.data;

  const applied = useMemo(
    () => changes.map((ch) => loaded && changeApplied(ch, tasks.data ?? [], goals.data ?? [])),
    [changes, loaded, tasks.data, goals.data],
  );
  // unticked = the user opted out; everything else not yet applied is selected
  const [skipped, setSkipped] = useState<Set<number>>(new Set());
  const pending = changes.map((_, i) => i).filter((i) => !applied[i]);
  const selected = pending.filter((i) => !skipped.has(i));

  const [toast, setToast] = useState<string | null>(null);
  useEffect(() => {
    if (!toast) return;
    const id = setTimeout(() => setToast(null), TOAST_MS);
    return () => clearTimeout(id);
  }, [toast]);

  function toggle(i: number) {
    setSkipped((prev) => {
      const next = new Set(prev);
      if (next.has(i)) next.delete(i);
      else next.add(i);
      return next;
    });
  }

  function run() {
    if (!selected.length) return;
    apply.mutate(
      selected.map((i) => changes[i]),
      {
        onSuccess: (n) => setToast(t('coach_applied', { n })),
        onError: (e) =>
          notify(t('coach_apply_failed'), t('coach_apply_failed_body', { n: e.index + 1, e: e.message })),
      },
    );
  }

  const taskTitle = (id: string) => tasks.data?.find((x) => x.id === id)?.title ?? t('coach_change_gone');

  function describe(ch: PlanChange): { title: string; detail: string } {
    switch (ch.op) {
      case 'add_task':
        return { title: ch.task.title, detail: `${fmtDays(ch.task.days)} · ${ch.task.start}–${ch.task.end}` };
      case 'move_task': {
        const task = tasks.data?.find((x) => x.id === ch.taskId);
        // what the move affects: the new days, the task's current days, or its one date
        const when = task?.day
          ? short(parseDay(task.day))
          : fmtDays(ch.days.length ? ch.days : (task?.days ?? []));
        return { title: taskTitle(ch.taskId), detail: `→ ${ch.start}–${ch.end}${when ? ` · ${when}` : ''}` };
      }
      case 'remove_task':
        return { title: taskTitle(ch.taskId), detail: '' };
      case 'set_goal_target': {
        const goal = goals.data?.find((g) => g.id === ch.goalId);
        return {
          title: goal?.title ?? t('coach_change_gone'),
          detail: t('coach_change_target', { from: goal ? goal.target : '?', to: ch.target }),
        };
      }
    }
  }

  if (!changes.length) return null;
  const all = selected.length === pending.length;

  return (
    <Card>
      {changes.map((ch, i) => {
        const done = applied[i];
        const on = done || selected.includes(i);
        const d = describe(ch);
        return (
          <PressableScale
            key={i}
            accessibilityRole="checkbox"
            accessibilityState={{ checked: on, disabled: done }}
            disabled={done || apply.isPending}
            onPress={() => toggle(i)}
            haptic
            scaleTo={0.98}
            style={[
              styles.row,
              { borderBottomColor: c.border, borderBottomWidth: i === changes.length - 1 ? 0 : StyleSheet.hairlineWidth },
            ]}>
            <View style={{ flex: 1, gap: 2 }}>
              <AppText variant="label" color={c.textSecondary}>
                {t(OP_KEY[ch.op])}
              </AppText>
              <AppText weight="medium">{d.title}</AppText>
              {d.detail ? <AppText variant="caption">{d.detail}</AppText> : null}
              {ch.reason ? (
                <AppText variant="caption" muted style={{ marginTop: 2 }}>
                  {ch.reason}
                </AppText>
              ) : null}
              {done ? (
                <View style={styles.done}>
                  <Icon name="check" size={14} color={c.success} />
                  <AppText variant="caption" color={c.success}>
                    {t('coach_change_applied')}
                  </AppText>
                </View>
              ) : null}
            </View>
            {done ? null : <CheckCircle checked={on} />}
          </PressableScale>
        );
      })}

      {toast ? (
        <Animated.View
          entering={FadeIn}
          exiting={FadeOut}
          accessibilityLiveRegion="polite"
          style={[styles.toast, { backgroundColor: c.successSoft }]}>
          <Icon name="check" size={16} color={c.success} />
          <AppText variant="label" color={c.success}>
            {toast}
          </AppText>
        </Animated.View>
      ) : null}

      {pending.length ? (
        <View style={{ marginTop: Spacing.md }}>
          <Button
            label={all ? t('coach_apply_all') : t('coach_apply_selected', { n: selected.length })}
            onPress={run}
            loading={apply.isPending}
            disabled={!loaded || !selected.length}
          />
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.md },
  done: { flexDirection: 'row', alignItems: 'center', gap: 4, marginTop: 4 },
  toast: {
    marginTop: Spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: Radius.pill,
    alignSelf: 'flex-start',
  },
});
