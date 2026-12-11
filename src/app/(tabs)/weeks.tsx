import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { AppText, Card, CheckRow, ProgressBar, QueryState, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { ROADMAP_START, WEEKS, weekTaskId } from '@/data/roadmap';
import { addDays, daysBetween, thaiShort } from '@/lib/date';
import { useChecks, useToggleCheck } from '@/lib/queries';

export default function WeeksScreen() {
  const c = useTheme();
  const current = Math.floor(daysBetween(ROADMAP_START, new Date()) / 7);
  const [open, setOpen] = useState<number | null>(
    Math.min(Math.max(current, 0), WEEKS.length - 1),
  );
  const checks = useChecks();
  const toggle = useToggleCheck();
  const done = checks.data ?? {};

  return (
    <Screen title="12 สัปดาห์แรก" subtitle="จาก 0 สู่ 10,000 บาทแรก · แตะเพื่อเปิดดูงาน">
      <QueryState loading={checks.isLoading} error={checks.error} />
      {WEEKS.map((w, i) => {
        const start = addDays(ROADMAP_START, i * 7);
        const ids = w.tasks.map((_, j) => weekTaskId(i, j));
        const n = ids.filter((id) => done[id]).length;
        const isOpen = open === i;
        const isNow = i === current;
        return (
          <Card key={i} tone={isNow ? 'primary' : 'surface'} style={{ paddingVertical: Spacing.md }}>
            <Pressable onPress={() => setOpen(isOpen ? null : i)} accessibilityRole="button">
              <View style={{ flexDirection: 'row', justifyContent: 'space-between', gap: Spacing.sm }}>
                <AppText variant="caption">
                  สัปดาห์ที่ {i + 1} · {thaiShort(start)} – {thaiShort(addDays(start, 6))}
                  {isNow ? ' · สัปดาห์นี้' : ''}
                </AppText>
                <AppText variant="caption">
                  {n}/{ids.length}
                </AppText>
              </View>
              <AppText variant="heading">{w.title}</AppText>
              <AppText style={{ color: c.primary, marginBottom: Spacing.sm }}>เป้า: {w.target}</AppText>
              <ProgressBar value={n / ids.length} height={6} />
            </Pressable>
            {isOpen ? (
              <View style={{ marginTop: Spacing.sm }}>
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
