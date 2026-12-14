import { useRef } from 'react';
import { ScrollView, StyleSheet, View, type NativeScrollEvent, type NativeSyntheticEvent } from 'react-native';

import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

const ITEM = 40;
const VISIBLE = 5;
const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = Array.from({ length: 12 }, (_, i) => i * 5);

/** 24-hour time picker made of two snapping wheels (hours, minutes in 5-minute steps) */
export function TimeWheel({ h, m, onChange }: { h: number; m: number; onChange: (h: number, m: number) => void }) {
  const c = useTheme();
  const minute = Math.round(m / 5) * 5;
  return (
    <View style={styles.wrap}>
      <View pointerEvents="none" style={[styles.band, { backgroundColor: c.background }]} />
      <Wheel values={HOURS} value={h} onChange={(v) => onChange(v, minute)} />
      <AppText variant="heading" style={{ fontSize: 22 }}>
        :
      </AppText>
      <Wheel values={MINUTES} value={minute % 60} onChange={(v) => onChange(h, v)} />
    </View>
  );
}

function Wheel({ values, value, onChange }: { values: number[]; value: number; onChange: (v: number) => void }) {
  const c = useTheme();
  const last = useRef(value);
  const index = Math.max(0, values.indexOf(value));
  const settle = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const i = Math.min(values.length - 1, Math.max(0, Math.round(e.nativeEvent.contentOffset.y / ITEM)));
    if (values[i] !== last.current) {
      last.current = values[i];
      onChange(values[i]);
    }
  };
  return (
    <ScrollView
      style={{ height: ITEM * VISIBLE, width: 64 }}
      contentContainerStyle={{ paddingVertical: ITEM * ((VISIBLE - 1) / 2) }}
      showsVerticalScrollIndicator={false}
      snapToInterval={ITEM}
      decelerationRate="fast"
      contentOffset={{ x: 0, y: index * ITEM }}
      onMomentumScrollEnd={settle}
      onScrollEndDrag={settle}
      nestedScrollEnabled>
      {values.map((v) => (
        <View key={v} style={styles.item}>
          <AppText variant="heading" color={v === value ? c.text : c.textSecondary} style={{ fontSize: 22, lineHeight: 30 }}>
            {String(v).padStart(2, '0')}
          </AppText>
        </View>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.sm, marginTop: Spacing.md },
  band: { position: 'absolute', left: Spacing.xl, right: Spacing.xl, height: ITEM, borderRadius: ITEM / 2 },
  item: { height: ITEM, alignItems: 'center', justifyContent: 'center' },
});
