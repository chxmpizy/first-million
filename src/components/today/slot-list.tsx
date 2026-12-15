import { StyleSheet, View } from 'react-native';

import { TaskItem } from '@/components/task-item';
import { AppText, Button, Card } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { busyKindAt, type Task } from '@/lib/tasks';
import type { Block, DaySlot } from '@shared/slots';

type Row =
  | { kind: 'task'; key: string; time: string; task: Task; span: number }
  | { kind: 'busy' | 'free'; key: string; time: string; label: 'work' | 'study' | null };

/** Merge consecutive slots of the same task into one row; the rest stay one row per slot. */
function toRows(slots: DaySlot[], byId: Map<string, Task>, blocks: Block[], weekday: number): Row[] {
  const rows: Row[] = [];
  for (let i = 0; i < slots.length; i++) {
    const s = slots[i];
    if (s.kind === 'planned' && s.taskId && byId.has(s.taskId)) {
      let span = 1;
      while (slots[i + span]?.taskId === s.taskId) span++;
      rows.push({ kind: 'task', key: `${s.index}-${s.taskId}`, time: s.time, task: byId.get(s.taskId)!, span });
      i += span - 1;
    } else {
      rows.push({
        kind: s.kind === 'busy' ? 'busy' : 'free',
        key: `${s.index}`,
        time: s.time,
        label: s.kind === 'busy' ? busyKindAt(blocks, weekday, s.index) : null,
      });
    }
  }
  return rows;
}

/**
 * The selected day as 30-minute rows: a "Now" card on top, then every waking slot.
 * A task that spans several slots is one tall row. Untimed tasks follow at the end.
 */
export function SlotList({
  slots,
  nowIndex,
  tasks,
  untimed,
  blocks,
  weekday,
  isDone,
  canPull,
  onPull,
  onToggle,
  onEdit,
  onDelete,
}: {
  slots: DaySlot[];
  nowIndex: number | null;
  tasks: Task[];
  untimed: Task[];
  blocks: Block[];
  weekday: number;
  isDone: (task: Task) => boolean;
  canPull: boolean;
  onPull: () => void;
  onToggle: (task: Task) => void;
  onEdit: (task: Task) => void;
  onDelete: (task: Task) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  const byId = new Map(tasks.map((x) => [x.id, x]));
  const rows = toRows(slots, byId, blocks, weekday);
  const nowSlot = nowIndex === null ? null : slots.find((s) => s.index === nowIndex);
  const nowTask = nowSlot?.taskId ? byId.get(nowSlot.taskId) : undefined;
  const nowBusy = nowSlot?.kind === 'busy' ? busyKindAt(blocks, weekday, nowSlot.index) : null;

  return (
    <>
      {nowSlot ? (
        <Card tone={nowTask ? 'inverse' : 'muted'} style={{ marginBottom: Spacing.md }}>
          <AppText variant="label" color={nowTask ? c.inverseMuted : c.textSecondary}>
            {t('now')} · {nowSlot.time}
          </AppText>
          {nowTask ? (
            <AppText weight="medium" color={c.onInverse}>
              {nowTask.title}
            </AppText>
          ) : nowBusy ? (
            <AppText weight="medium">{t(nowBusy === 'work' ? 'slot_work' : 'slot_study')}</AppText>
          ) : (
            <>
              <AppText weight="medium">{t('slot_free_pull')}</AppText>
              {canPull ? (
                <View style={{ marginTop: Spacing.sm }}>
                  <Button label={t('pull_next_in')} onPress={onPull} kind="secondary" />
                </View>
              ) : null}
            </>
          )}
        </Card>
      ) : null}

      {rows.map((r) =>
        r.kind === 'task' ? (
          <View key={r.key} style={{ minHeight: r.span * ROW_H }}>
            <TaskItem
              task={r.task}
              checked={isDone(r.task)}
              status={nowTask?.id === r.task.id ? 'now' : undefined}
              onToggle={() => onToggle(r.task)}
              onEdit={() => onEdit(r.task)}
              onDelete={() => onDelete(r.task)}
            />
          </View>
        ) : (
          <View key={r.key} style={styles.slot}>
            <AppText variant="caption" style={styles.time}>
              {r.time}
            </AppText>
            <View
              style={[
                styles.pill,
                { backgroundColor: r.kind === 'busy' ? c.surface : 'transparent', borderColor: c.border },
              ]}>
              <AppText variant="caption">
                {r.kind === 'busy' ? t(r.label === 'study' ? 'slot_study' : 'slot_work') : t('slot_free')}
              </AppText>
            </View>
          </View>
        ),
      )}

      {untimed.length ? (
        <View style={{ marginTop: Spacing.md }}>
          <AppText variant="label" muted style={{ marginBottom: Spacing.sm }}>
            {t('part_anytime')}
          </AppText>
          {untimed.map((x) => (
            <TaskItem
              key={x.id}
              task={x}
              checked={isDone(x)}
              onToggle={() => onToggle(x)}
              onEdit={() => onEdit(x)}
              onDelete={() => onDelete(x)}
            />
          ))}
        </View>
      ) : null}
    </>
  );
}

const ROW_H = 24;
const styles = StyleSheet.create({
  slot: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 32 },
  time: { width: 46 },
  pill: { flex: 1, borderRadius: Radius.sm, borderWidth: StyleSheet.hairlineWidth, paddingHorizontal: Spacing.md, paddingVertical: 4 },
});
