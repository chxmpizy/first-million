import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card, ProgressBar, QueryState, Screen, Stat } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { GOAL, MILESTONES, type Milestone } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { baht, daysBetween, parseDay } from '@/lib/date';
import { computeFigures, type Figures } from '@/lib/figures';
import { useChecks, useMoney, useSettings, useToggleCheck } from '@/lib/queries';

function progressOf(m: Milestone, f: Figures, manualDone: boolean) {
  if (m.kind === 'manual') return { value: manualDone ? 1 : 0, current: 0 };
  const current = m.kind === 'biz' ? f.bizTotal : m.kind === 'nw' ? f.netWorth : f.bestMonth;
  return { value: Math.min(1, current / m.target), current };
}

export default function GoalsScreen() {
  const c = useTheme();
  const money = useMoney();
  const settings = useSettings();
  const checks = useChecks();
  const toggle = useToggleCheck();
  const f = computeFigures(money.data);
  const deadline = settings.data?.deadline;
  const daysLeft = deadline ? Math.max(0, daysBetween(new Date(), parseDay(deadline))) : null;

  return (
    <Screen title="เป้าหมาย" subtitle="1,000,000 บาทก่อนวันเกิดปีที่ 24">
      <QueryState loading={money.isLoading} error={money.error ?? checks.error} />

      <Card tone="primary">
        <AppText variant="caption">เงินเก็บตอนนี้{f.netWorthIsDefault ? ' (ยอดเริ่มต้น)' : ''}</AppText>
        <AppText variant="number">{baht(f.netWorth)}</AppText>
        <AppText variant="caption" style={{ marginBottom: Spacing.sm }}>
          {((f.netWorth / GOAL) * 100).toFixed(1)}% ของ 1,000,000
        </AppText>
        <ProgressBar value={f.netWorth / GOAL} color={c.accent} height={10} />
        <View style={styles.stats}>
          <Stat label="วันที่เหลือ" value={daysLeft === null ? '–' : daysLeft.toLocaleString('en-US')} />
          <Stat label="ธุรกิจสะสม" value={baht(f.bizTotal)} />
          <Stat label="เดือนนี้" value={baht(f.thisMonth)} />
        </View>
      </Card>

      <AppText variant="heading" style={{ marginBottom: Spacing.sm }}>
        เป้าย่อย 12 ขั้น
      </AppText>
      <Card>
        {MILESTONES.map((m, i) => {
          const manualDone = !!checks.data?.[m.id];
          const p = progressOf(m, f, manualDone);
          const reached = p.value >= 1;
          return (
            <Pressable
              key={m.id}
              disabled={m.kind !== 'manual'}
              onPress={() => toggle.mutate({ id: m.id, done: !manualDone })}
              style={[styles.ms, { borderBottomColor: c.border, borderBottomWidth: i === MILESTONES.length - 1 ? 0 : StyleSheet.hairlineWidth }]}>
              <View style={[styles.badge, { backgroundColor: reached ? c.primary : c.surfaceMuted }]}>
                <AppText variant="caption" style={{ color: reached ? c.onPrimary : c.textSecondary, fontWeight: '700' }}>
                  {reached ? '✓' : i + 1}
                </AppText>
              </View>
              <View style={{ flex: 1, gap: 6 }}>
                <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }}>
                  <AppText style={{ flex: 1, fontWeight: '600' }}>{m.title}</AppText>
                  <AppText variant="caption">{m.due}</AppText>
                </View>
                <ProgressBar value={p.value} height={6} />
                <AppText variant="caption">
                  {m.kind === 'manual'
                    ? manualDone ? 'ทำได้แล้ว · แตะเพื่อยกเลิก' : 'แตะเมื่อทำได้แล้ว'
                    : `${baht(p.current)} / ${baht(m.target)}${m.kind === 'month' ? ' (เดือนที่ดีที่สุด)' : ''}`}
                </AppText>
              </View>
            </Pressable>
          );
        })}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  stats: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg },
  ms: { flexDirection: 'row', gap: Spacing.md, paddingVertical: Spacing.md, alignItems: 'flex-start' },
  badge: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
