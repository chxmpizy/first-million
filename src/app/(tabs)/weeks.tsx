import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  CheckRow,
  Chip,
  Icon,
  PressableScale,
  ProgressBar,
  QueryState,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { ROADMAP_START, WEEKS, weekTaskId } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { addDays, daysBetween, thaiShort } from '@/lib/date';
import { useChecks, useToggleCheck } from '@/lib/queries';

export default function WeeksScreen() {
  const c = useTheme();
  const current = Math.floor(daysBetween(ROADMAP_START, new Date()) / 7);
  const focus = Math.min(Math.max(current, 0), WEEKS.length - 1);
  const [open, setOpen] = useState<number | null>(focus);
  const checks = useChecks();
  const toggle = useToggleCheck();
  const done = checks.data ?? {};

  const idsOf = (i: number) => WEEKS[i].tasks.map((_, j) => weekTaskId(i, j));
  const countOf = (i: number) => idsOf(i).filter((id) => done[id]).length;
  const total = WEEKS.reduce((n, w) => n + w.tasks.length, 0);
  const totalDone = WEEKS.reduce((n, _, i) => n + countOf(i), 0);
  const fw = WEEKS[focus];
  const fStart = addDays(ROADMAP_START, focus * 7);

  return (
    <Screen title="12 สัปดาห์แรก" subtitle="จาก 0 สู่ 10,000 บาทแรก">
      {/* สัปดาห์ปัจจุบัน */}
      <Card tone="inverse">
        <View style={styles.head}>
          <Chip
            label={current < 0 ? 'เริ่ม ' + thaiShort(ROADMAP_START) : `สัปดาห์ที่ ${focus + 1}`}
            tone="inverse"
          />
          <AppText variant="caption" color={c.inverseMuted}>
            {thaiShort(fStart)} – {thaiShort(addDays(fStart, 6))}
          </AppText>
        </View>
        <AppText variant="title" color={c.onInverse} style={{ marginTop: Spacing.md }}>
          {fw.title}
        </AppText>
        <AppText color={c.inverseMuted} style={{ marginBottom: Spacing.lg }}>
          เป้า: {fw.target}
        </AppText>
        <View style={styles.head}>
          <AppText variant="caption" color={c.inverseMuted}>
            สัปดาห์นี้
          </AppText>
          <AppText variant="label" color={c.onInverse}>
            {countOf(focus)}/{fw.tasks.length}
          </AppText>
        </View>
        <ProgressBar value={countOf(focus) / fw.tasks.length} color={c.accent} track={c.inverseSoft} />
        <View style={[styles.head, { marginTop: Spacing.md }]}>
          <AppText variant="caption" color={c.inverseMuted}>
            ทั้ง 12 สัปดาห์
          </AppText>
          <AppText variant="label" color={c.onInverse}>
            {totalDone}/{total}
          </AppText>
        </View>
        <ProgressBar value={totalDone / total} color={c.onInverse} track={c.inverseSoft} height={6} />
      </Card>

      <SectionTitle title="ทุกสัปดาห์" right={<AppText variant="caption">แตะเพื่อเปิดดูงาน</AppText>} />
      <QueryState loading={checks.isLoading} error={checks.error} />

      {WEEKS.map((w, i) => {
        const start = addDays(ROADMAP_START, i * 7);
        const ids = idsOf(i);
        const n = countOf(i);
        const isOpen = open === i;
        const isNow = i === current;
        const complete = n === ids.length;
        return (
          <Card key={i} index={i} tone={isNow ? 'accent' : 'surface'} style={{ padding: Spacing.lg }}>
            <PressableScale
              onPress={() => setOpen(isOpen ? null : i)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              scaleTo={0.98}
              style={styles.weekRow}>
              <View style={[styles.badge, { backgroundColor: complete ? c.primary : isNow ? c.surface : c.background }]}>
                {complete ? (
                  <Icon name="check" size={18} color={c.onPrimary} />
                ) : (
                  <AppText weight="semibold">{i + 1}</AppText>
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="caption">
                  {thaiShort(start)} – {thaiShort(addDays(start, 6))}
                  {isNow ? ' · สัปดาห์นี้' : ''}
                </AppText>
                <AppText weight="medium" numberOfLines={isOpen ? undefined : 1}>
                  {w.title}
                </AppText>
              </View>
              <AppText variant="label" muted>
                {n}/{ids.length}
              </AppText>
              <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
                <Icon name="chevronDown" size={18} color={c.textSecondary} />
              </View>
            </PressableScale>
            <View style={{ marginTop: Spacing.md }}>
              <ProgressBar value={n / ids.length} height={6} track={isNow ? c.surface : c.surfaceMuted} />
            </View>
            {isOpen ? (
              <View style={{ marginTop: Spacing.sm }}>
                <Chip label={`เป้า: ${w.target}`} tone={isNow ? 'surface' : 'accent'} style={{ marginVertical: Spacing.sm }} />
                {w.tasks.map((t, j) => (
                  <CheckRow
                    key={ids[j]}
                    title={t}
                    checked={!!done[ids[j]]}
                    onToggle={() => toggle.mutate({ id: ids[j], done: !done[ids[j]] })}
                    last={j === w.tasks.length - 1}
                  />
                ))}
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm, marginBottom: 6 },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
