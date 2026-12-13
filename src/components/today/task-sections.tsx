import { StyleSheet, View } from 'react-native';

import { TaskItem } from '@/components/task-item';
import { AppText, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';
import { partOf, type DayPart, type Task } from '@/lib/tasks';

const PARTS: DayPart[] = ['morning', 'afternoon', 'evening', 'anytime'];

/**
 * The to-do list of the selected day, grouped Morning / Afternoon / Evening / Anytime,
 * each group with a "done/total" count. Shows an empty card when nothing matches.
 */
export function TaskSections({
  tasks,
  loading,
  filtered,
  isDone,
  nowId,
  nextId,
  onToggle,
  onEdit,
  onDelete,
}: {
  tasks: Task[];
  loading: boolean;
  filtered: boolean;
  isDone: (task: Task) => boolean;
  nowId?: string;
  nextId?: string;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <>
      {!loading && tasks.length === 0 ? (
        <Card tone="muted">
          <AppText muted>{t(filtered ? 'no_tasks_filter' : 'no_tasks')}</AppText>
        </Card>
      ) : null}

      {PARTS.map((part) => {
        const list = tasks.filter((x) => partOf(x) === part);
        if (!list.length) return null;
        const n = list.filter((x) => isDone(x)).length;
        return (
          <View key={part} style={{ marginBottom: Spacing.sm }}>
            <View style={styles.partHead}>
              <AppText variant="label" muted>
                {t(`part_${part}` as TKey)}
              </AppText>
              <View style={[styles.partLine, { backgroundColor: c.border }]} />
              <AppText variant="caption">
                {n}/{list.length}
              </AppText>
            </View>
            {list.map((x) => (
              <TaskItem
                key={x.id}
                task={x}
                checked={isDone(x)}
                status={x.id === nowId ? 'now' : x.id === nextId ? 'next' : undefined}
                onToggle={() => onToggle(x)}
                onEdit={() => onEdit(x)}
                onDelete={() => onDelete(x)}
              />
            ))}
          </View>
        );
      })}
    </>
  );
}

const styles = StyleSheet.create({
  partHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm, marginTop: Spacing.xs },
  partLine: { flex: 1, height: StyleSheet.hairlineWidth },
});
