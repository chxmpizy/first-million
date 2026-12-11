import { HabitGrid } from '@/components/habit-grid';
import { AppText, Card, CheckRow, ProgressBar, QueryState, Screen } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { HABITS } from '@/data/roadmap';
import { addDays, thaiLong, toDay } from '@/lib/date';
import { useHabitLogs, useToggleHabit } from '@/lib/queries';

const GRID_DAYS = 21;

export default function TodayScreen() {
  const now = new Date();
  const today = toDay(now);
  const since = toDay(addDays(now, -(GRID_DAYS - 1)));
  const days = Array.from({ length: GRID_DAYS }, (_, i) => toDay(addDays(now, i - (GRID_DAYS - 1))));

  const logs = useHabitLogs(since);
  const toggle = useToggleHabit(since);
  const done = logs.data ?? new Set<string>();
  const doneToday = HABITS.filter((h) => done.has(`${today}_${h.id}`)).length;

  // นับวันติดกันที่ทำทั้ง "ทักลูกค้า" และ "ทำงาน" (วันนี้ยังไม่ทำไม่ถือว่าขาด)
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const ok = done.has(`${days[i]}_dm`) && done.has(`${days[i]}_work`);
    if (ok) streak++;
    else if (i !== days.length - 1) break;
  }

  return (
    <Screen title="วันนี้" subtitle={thaiLong(now)}>
      <QueryState loading={logs.isLoading} error={logs.error} />

      <Card tone="primary">
        <AppText variant="heading">
          ทำแล้ว {doneToday} / {HABITS.length}
        </AppText>
        <AppText variant="caption" style={{ marginBottom: Spacing.md }}>
          ทักลูกค้า + ทำงาน ติดกัน {streak} วัน
        </AppText>
        <ProgressBar value={doneToday / HABITS.length} />
      </Card>

      <Card>
        {HABITS.map((h, i) => (
          <CheckRow
            key={h.id}
            leading={h.time}
            title={h.title}
            hint={h.hint}
            checked={done.has(`${today}_${h.id}`)}
            onToggle={() => toggle.mutate({ day: today, habitId: h.id, done: !done.has(`${today}_${h.id}`) })}
            last={i === HABITS.length - 1}
          />
        ))}
      </Card>

      <Card tone="muted">
        <AppText variant="heading">วันที่แย่ก็ยังทำขั้นต่ำ</AppText>
        <AppText muted>ทักลูกค้า 1 คน และทำงาน 25 นาที · ขาดได้ 1 วัน ห้ามขาด 2 วันติด</AppText>
      </Card>

      <Card>
        <AppText variant="heading" style={{ marginBottom: Spacing.md }}>
          {GRID_DAYS} วันล่าสุด
        </AppText>
        <HabitGrid habits={HABITS} days={days} done={done} />
      </Card>
    </Screen>
  );
}
