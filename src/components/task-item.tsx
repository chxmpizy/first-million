import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';

import { AppText, CheckCircle, Chip, Icon, PressableScale, type IconName } from '@/components/ui';
import { CategoryColors, Radius, Spacing } from '@/constants/theme';
import type { Category } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { formatMinutes, useI18n, type TKey } from '@/lib/i18n';
import { durationMin, stepsOf, type Task } from '@/lib/tasks';

export const CATEGORY_ICON: Record<Category, IconName> = {
  deep: 'sparkles',
  client: 'chat',
  work: 'laptop',
  study: 'book',
  health: 'walk',
  life: 'leaf',
};
export const categoryLabel = (c: Category) => `cat_${c}` as TKey;

export function CategoryBadge({ category, size = 28 }: { category: Category; size?: number }) {
  const c = useTheme();
  return (
    <View style={[styles.badge, { width: size, height: size, borderRadius: size / 2, backgroundColor: CategoryColors[category] }]}>
      <Icon name={CATEGORY_ICON[category]} size={size * 0.5} color={c.onAccent} />
    </View>
  );
}

/**
 * One to-do: time on the left, card on the right.
 * Tap the card to show steps and actions, tap the circle to tick, long-press to edit.
 */
export function TaskItem({
  task,
  checked,
  status,
  onToggle,
  onEdit,
  onDelete,
}: {
  task: Task;
  checked: boolean;
  status?: 'now' | 'next';
  onToggle: () => void;
  onEdit: () => void;
  onDelete: () => void;
}) {
  const c = useTheme();
  const { t, lang } = useI18n();
  const [open, setOpen] = useState(status === 'now');
  const steps = stepsOf(task.note);
  const mins = durationMin(task);
  const now = status === 'now' && !checked;
  const fg = now ? c.onInverse : c.text;
  const sub = now ? c.inverseMuted : c.textSecondary;

  const meta = [
    mins ? formatMinutes(mins, lang) : null,
    steps.length > 1 ? t('steps', { n: steps.length }) : null,
  ].filter(Boolean);

  return (
    <Animated.View layout={LinearTransition.duration(220)} style={styles.row}>
      <View style={styles.time}>
        <AppText variant="label" color={checked ? c.textSecondary : c.text}>
          {task.start_time ?? '—'}
        </AppText>
        {task.end_time ? <AppText variant="caption">{task.end_time}</AppText> : null}
      </View>

      <View style={[styles.card, { backgroundColor: now ? c.inverse : c.surface }]}>
        <View style={styles.top}>
          <PressableScale
            scaleTo={0.985}
            onPress={() => setOpen((o) => !o)}
            onLongPress={onEdit}
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            style={{ flex: 1, minWidth: 0 }}>
            <View style={styles.head}>
              <CategoryBadge category={task.category} />
              <AppText variant="caption" color={sub} style={{ flexShrink: 1 }} numberOfLines={1}>
                {t(categoryLabel(task.category))}
              </AppText>
              {status && !checked ? (
                <Chip
                  label={t(status === 'now' ? 'now' : 'up_next')}
                  tone={status === 'now' ? 'accent' : 'surface'}
                  style={status === 'next' && { backgroundColor: c.background }}
                />
              ) : null}
            </View>
            <AppText
              weight="medium"
              color={checked ? c.textSecondary : fg}
              style={[{ marginTop: Spacing.sm }, checked && { textDecorationLine: 'line-through' }]}>
              {task.title}
            </AppText>
            {meta.length || (!open && steps.length === 1) ? (
              <AppText variant="caption" color={sub} numberOfLines={1}>
                {[...meta, !open && steps.length === 1 ? steps[0] : null].filter(Boolean).join(' · ')}
              </AppText>
            ) : null}
          </PressableScale>
          <Pressable
            onPress={onToggle}
            hitSlop={12}
            accessibilityRole="checkbox"
            accessibilityState={{ checked }}
            aria-checked={checked}
            accessibilityLabel={task.title}>
            <CheckCircle checked={checked} />
          </Pressable>
        </View>

        {open ? (
          <Animated.View entering={FadeIn.duration(180)} exiting={FadeOut.duration(120)}>
            {steps.length ? (
              <View style={[styles.steps, { borderTopColor: now ? c.inverseSoft : c.border }]}>
                {steps.map((s, i) => (
                  <View key={i} style={styles.step}>
                    <View style={[styles.stepDot, { backgroundColor: CategoryColors[task.category] }]} />
                    <AppText color={now ? c.inverseMuted : c.textSecondary} style={{ flex: 1 }}>
                      {s}
                    </AppText>
                  </View>
                ))}
              </View>
            ) : null}
            <View style={styles.actions}>
              <Action icon="edit" label={t('edit_task')} onPress={onEdit} dark={now} />
              <Action icon="trash" label={t('delete')} onPress={onDelete} dark={now} danger />
            </View>
          </Animated.View>
        ) : null}
      </View>
    </Animated.View>
  );
}

function Action({
  icon,
  label,
  onPress,
  dark,
  danger,
}: {
  icon: IconName;
  label: string;
  onPress: () => void;
  dark?: boolean;
  danger?: boolean;
}) {
  const c = useTheme();
  const color = danger ? c.danger : dark ? c.onInverse : c.text;
  return (
    <PressableScale
      haptic
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={label}
      style={[styles.action, { backgroundColor: dark ? c.inverseSoft : c.background }]}>
      <Icon name={icon} size={15} color={color} />
      <AppText variant="label" color={color}>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: Spacing.md, marginBottom: Spacing.sm },
  time: { width: 46, paddingTop: Spacing.lg, alignItems: 'flex-start' },
  card: { flex: 1, minWidth: 0, borderRadius: Radius.md + 4, padding: Spacing.lg },
  top: { flexDirection: 'row', alignItems: 'flex-start', gap: Spacing.md },
  head: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  badge: { alignItems: 'center', justifyContent: 'center' },
  steps: { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth, gap: 6 },
  step: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  stepDot: { width: 6, height: 6, borderRadius: 3, marginTop: 8 },
  actions: { flexDirection: 'row', gap: Spacing.sm, marginTop: Spacing.md },
  action: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: Radius.pill,
  },
});
