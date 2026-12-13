import { router } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { HabitGrid } from '@/components/habit-grid';
import {
  AppText,
  Card,
  CheckRow,
  Chip,
  Icon,
  IconButton,
  PressableScale,
  ProgressBar,
  QueryState,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { HABITS } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { addDays, parseDay, thaiShort, toDay } from '@/lib/date';
import { useHabitLogs, useToggleHabit } from '@/lib/queries';

const GRID_DAYS = 21;
const DOW = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];

function greeting(h: number) {
  if (h < 11) return 'อรุณสวัสดิ์';
  if (h < 17) return 'สวัสดีตอนบ่าย';
  return 'สวัสดีตอนเย็น';
}

export default function TodayScreen() {
  const c = useTheme();
  const { session } = useAuth();
  const now = new Date();
  const today = toDay(now);
  const since = toDay(addDays(now, -(GRID_DAYS - 1)));
  const days = Array.from({ length: GRID_DAYS }, (_, i) => toDay(addDays(now, i - (GRID_DAYS - 1))));

  // สัปดาห์นี้ จันทร์–อาทิตย์
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const [selected, setSelected] = useState(today);

  const logs = useHabitLogs(since);
  const toggle = useToggleHabit(since);
  const done = logs.data ?? new Set<string>();
  const doneOn = (d: string) => HABITS.filter((h) => done.has(`${d}_${h.id}`)).length;
  const doneSelected = doneOn(selected);

  // นับวันติดกันที่ทำทั้ง "ทักลูกค้า" และ "ทำงาน" (วันนี้ยังไม่ทำไม่ถือว่าขาด)
  let streak = 0;
  for (let i = days.length - 1; i >= 0; i--) {
    const ok = done.has(`${days[i]}_dm`) && done.has(`${days[i]}_work`);
    if (ok) streak++;
    else if (i !== days.length - 1) break;
  }
  const rate = days.reduce((n, d) => n + doneOn(d), 0) / (days.length * HABITS.length);

  const initial = (session?.user.email ?? 'F').charAt(0).toUpperCase();
  const isToday = selected === today;

  return (
    <Screen
      header={
        <View style={{ marginBottom: Spacing.xl }}>
          <View style={styles.topRow}>
            <View style={[styles.avatar, { backgroundColor: c.accent }]}>
              <AppText variant="heading" weight="semibold" color={c.onAccent}>
                {initial}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="caption">{greeting(now.getHours())} 👋</AppText>
              <AppText weight="semibold">ล้านแรกก่อน 24</AppText>
            </View>
            <IconButton icon="goals" label="เป้าหมาย" onPress={() => router.navigate('/goals')} />
          </View>
          <AppText variant="display" style={{ marginTop: Spacing.xl }}>
            ทำวันนี้ให้ดี{'\n'}
            <AppText variant="display" style={{ fontFamily: Fonts.italic }}>
              ทีละอย่าง
            </AppText>{' '}
            🔥
          </AppText>
        </View>
      }>
      {/* แถบเลือกวัน */}
      <View style={styles.week}>
        {week.map((d) => {
          const key = toDay(d);
          const on = key === selected;
          const future = key > today;
          return (
            <PressableScale
              key={key}
              disabled={future}
              haptic
              scaleTo={0.92}
              accessibilityRole="button"
              accessibilityState={{ selected: on, disabled: future }}
              accessibilityLabel={thaiShort(d)}
              onPress={() => setSelected(key)}
              style={[
                styles.day,
                { backgroundColor: on ? c.primary : c.surface, opacity: future ? 0.45 : 1 },
              ]}>
              <AppText variant="caption" color={on ? c.onPrimary : c.textSecondary}>
                {DOW[d.getDay()]}
              </AppText>
              <AppText weight="semibold" color={on ? c.onPrimary : c.text} style={{ fontSize: 17 }}>
                {d.getDate()}
              </AppText>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: key === today && !on ? c.text : doneOn(key) === HABITS.length ? c.accent : 'transparent' },
                ]}
              />
            </PressableScale>
          );
        })}
      </View>

      {/* การ์ดสรุป 2 ใบ */}
      <View style={styles.tiles}>
        <Card style={styles.tile} index={1}>
          <View style={[styles.tileIcon, { backgroundColor: c.background }]}>
            <Icon name="hourglass" size={18} />
          </View>
          <AppText weight="medium" style={{ marginTop: Spacing.md }}>
            {isToday ? 'ทำแล้ววันนี้' : `ทำแล้ว ${thaiShort(parseDay(selected))}`}
          </AppText>
          <AppText variant="title">
            {doneSelected}
            <AppText muted> / {HABITS.length}</AppText>
          </AppText>
        </Card>
        <Card style={styles.tile} tone="accent" index={2}>
          <View style={[styles.tileIcon, { backgroundColor: c.surface }]}>
            <Icon name="flame" size={18} />
          </View>
          <AppText weight="medium" style={{ marginTop: Spacing.md }}>
            ทักลูกค้า+ทำงาน
          </AppText>
          <AppText variant="title">
            {streak}
            <AppText muted> วันติด</AppText>
          </AppText>
        </Card>
      </View>

      {/* การ์ดเข้ม: ภาพรวม 21 วัน */}
      <Card tone="inverse" index={3}>
        <View style={styles.cardHead}>
          <View style={{ flex: 1 }}>
            <AppText variant="heading" weight="semibold" color={c.onInverse}>
              ภาพรวม {GRID_DAYS} วัน
            </AppText>
            <AppText variant="caption" color={c.inverseMuted}>
              ทำครบ {Math.round(rate * 100)}% ของกิจวัตรทั้งหมด
            </AppText>
          </View>
          <IconButton icon="arrowOut" label="ดูงานสัปดาห์" tone="inverse" size={44} onPress={() => router.navigate('/weeks')} />
        </View>
        <ProgressBar value={rate} color={c.accent} track={c.inverseSoft} height={8} />
        <View style={{ marginTop: Spacing.lg }}>
          <HabitGrid habits={HABITS} days={days} done={done} />
        </View>
      </Card>

      <SectionTitle
        title={isToday ? 'กิจวัตรวันนี้' : `กิจวัตร ${thaiShort(parseDay(selected))}`}
        right={<Chip label={`${doneSelected}/${HABITS.length}`} tone={doneSelected === HABITS.length ? 'success' : 'surface'} />}
      />
      <QueryState loading={logs.isLoading} error={logs.error} />
      {HABITS.map((h) => {
        const id = `${selected}_${h.id}`;
        return (
          <CheckRow
            key={h.id}
            tile
            leading={h.time}
            title={h.title}
            hint={h.hint}
            checked={done.has(id)}
            onToggle={() => toggle.mutate({ day: selected, habitId: h.id, done: !done.has(id) })}
          />
        );
      })}

      <Card tone="muted" style={{ marginTop: Spacing.md }}>
        <View style={styles.cardHead}>
          <Icon name="shield" size={20} />
          <AppText weight="semibold" style={{ flex: 1 }}>
            วันที่แย่ก็ยังทำขั้นต่ำ
          </AppText>
        </View>
        <AppText muted>ทักลูกค้า 1 คน และทำงาน 25 นาที · ขาดได้ 1 วัน ห้ามขาด 2 วันติด</AppText>
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 52, height: 52, borderRadius: 26, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 6, marginBottom: Spacing.lg },
  day: { flex: 1, height: 82, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center', gap: 0 },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  tiles: { flexDirection: 'row', gap: Spacing.md },
  tile: { flex: 1, minWidth: 0 },
  tileIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
});
