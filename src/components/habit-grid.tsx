import { StyleSheet, View } from 'react-native';

import { AppText } from '@/components/ui';
import type { Habit } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';

/** ตารางย้อนหลังบนการ์ดสีเข้ม: แถวละ 1 กิจวัตร คอลัมน์ละ 1 วัน ช่องฟ้า = ทำแล้ว */
export function HabitGrid({ habits, days, done }: { habits: Habit[]; days: string[]; done: Set<string> }) {
  const c = useTheme();
  return (
    <View style={{ gap: 5 }}>
      {habits.map((h) => (
        <View key={h.id} style={styles.row}>
          <AppText variant="caption" numberOfLines={1} color={c.inverseMuted} style={styles.label}>
            {h.title.split(' ')[0]}
          </AppText>
          <View style={styles.cells}>
            {days.map((d) => (
              <View
                key={d}
                style={[styles.cell, { backgroundColor: done.has(`${d}_${h.id}`) ? c.accent : c.inverseSoft }]}
              />
            ))}
          </View>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { width: 64 },
  cells: { flex: 1, flexDirection: 'row', gap: 3 },
  cell: { flex: 1, aspectRatio: 1, borderRadius: 99 },
});
