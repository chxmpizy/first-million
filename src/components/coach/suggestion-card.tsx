import { StyleSheet, View } from 'react-native';

import { CategoryBadge, categoryLabel } from '@/components/task-item';
import { AppText, Card, Icon, PressableScale } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addDays, toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useSaveTask, useTasks, type CoachSuggestion } from '@/lib/queries';

/** One task the coach suggests: title, repeat days, why, steps, and an "Add to my list" button */
export function SuggestionCard({ s, index }: { s: CoachSuggestion; index: number }) {
  const c = useTheme();
  const { t, weekday } = useI18n();
  const tasks = useTasks();
  const save = useSaveTask();
  // already on the list (by title), so the button stays "Added" after reopening
  const added = !!tasks.data?.some((x) => x.title.trim() === s.title.trim());

  // a Monday, used only to print weekday names, shown Monday first
  const monday = new Date(2024, 0, 1);
  const repeat = s.days.length
    ? [...s.days]
        .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
        .map((wd) => weekday(addDays(monday, (wd + 6) % 7)))
        .join(' · ')
    : t('coach_once');
  const steps = s.note.split('\n').map((x) => x.trim()).filter(Boolean);

  function add() {
    if (added) return;
    save.mutate(
      {
        title: s.title,
        note: s.note,
        start_time: null,
        end_time: null,
        category: s.category,
        days: s.days,
        day: s.days.length ? null : toDay(),
      },
      { onError: (e) => notify(t('save_failed'), e.message) },
    );
  }

  return (
    <Card index={index}>
      <View style={[styles.row, { alignItems: 'flex-start' }]}>
        <CategoryBadge category={s.category} size={32} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{s.title}</AppText>
          <AppText variant="caption">
            {t(categoryLabel(s.category))} · {repeat}
          </AppText>
        </View>
      </View>
      {s.reason ? (
        <AppText muted style={{ marginTop: Spacing.md }}>
          {s.reason}
        </AppText>
      ) : null}
      {steps.length ? (
        <View style={{ marginTop: Spacing.sm, gap: 2 }}>
          {steps.map((x, i) => (
            <AppText key={i} variant="caption" color={c.text}>
              {i + 1}. {x}
            </AppText>
          ))}
        </View>
      ) : null}
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ disabled: added }}
        onPress={add}
        haptic
        style={[styles.add, { backgroundColor: added ? c.successSoft : c.primary }]}>
        <Icon name={added ? 'check' : 'plus'} size={16} color={added ? c.success : c.onPrimary} />
        <AppText variant="label" color={added ? c.success : c.onPrimary}>
          {added ? t('coach_added') : t('coach_add')}
        </AppText>
      </PressableScale>
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  add: {
    marginTop: Spacing.lg,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
});
