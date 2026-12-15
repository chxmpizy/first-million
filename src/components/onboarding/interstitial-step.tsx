import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';

import { AppText, Icon, type IconName } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

/**
 * Encouragement screen between questions: a large sentence with a bold middle part,
 * a short line under it, and a simple icon-based visual.
 */
export function InterstitialStep({ kind }: { kind: 'first' | 'grow' }) {
  const { t, lang } = useI18n();
  const k = kind === 'first' ? 'inter1' : 'inter2';
  const size = 30;
  const lh = Math.round(size * (lang === 'th' ? 1.5 : 1.25));
  return (
    <View style={{ flex: 1 }}>
      <Animated.View entering={FadeInDown.duration(450)} style={{ marginTop: Spacing.xxl * 1.5, paddingHorizontal: Spacing.md }}>
        <AppText weight="regular" style={[styles.big, { fontSize: size, lineHeight: lh }]}>
          {t(`${k}_a` as TKey)}
          <AppText weight="semibold" style={{ fontSize: size, lineHeight: lh }}>
            {t(`${k}_b` as TKey)}
          </AppText>
          {t(`${k}_c` as TKey)}
        </AppText>
        <AppText style={[styles.body, { marginTop: Spacing.xl }]}>{t(`${k}_body` as TKey)}</AppText>
      </Animated.View>
      <View style={{ flex: 1, minHeight: 260, justifyContent: 'flex-end' }}>
        {kind === 'first' ? <ToolTiles /> : <PlanCard />}
      </View>
    </View>
  );
}

/** Tilted tiles, one per part of the app */
function ToolTiles() {
  const c = useTheme();
  const { t } = useI18n();
  const tiles: { icon: IconName; label: TKey; rot: string; dy: number }[] = [
    { icon: 'weeks', label: 'feat_plan', rot: '-9deg', dy: 30 },
    { icon: 'wallet', label: 'feat_money', rot: '-4deg', dy: 0 },
    { icon: 'sparkles', label: 'feat_coach', rot: '5deg', dy: 22 },
    { icon: 'goals', label: 'feat_goals', rot: '10deg', dy: -6 },
  ];
  return (
    <View style={styles.tiles}>
      {tiles.map((x, n) => (
        <Animated.View
          key={x.label}
          entering={FadeInUp.delay(250 + n * 120).duration(450)}
          style={[styles.tile, { backgroundColor: c.surface, transform: [{ rotate: x.rot }, { translateY: x.dy }] }]}>
          <View style={[styles.tileIcon, { backgroundColor: c.primary }]}>
            <Icon name={x.icon} size={22} color={c.onPrimary} />
          </View>
          <AppText variant="label" style={{ textAlign: 'center' }} numberOfLines={2}>
            {t(x.label)}
          </AppText>
        </Animated.View>
      ))}
    </View>
  );
}

/** A tilted plan card: three ticked rows and a coin */
function PlanCard() {
  const c = useTheme();
  return (
    <Animated.View entering={FadeInUp.delay(250).duration(500)} style={styles.planWrap}>
      <View style={[styles.plan, { backgroundColor: c.surface }]}>
        {[0.8, 0.6, 0.7].map((w, n) => (
          <View key={n} style={styles.planRow}>
            <View style={[styles.tick, { backgroundColor: n < 2 ? c.primary : 'transparent', borderColor: c.primary }]}>
              {n < 2 ? <Icon name="check" size={12} color={c.onPrimary} /> : null}
            </View>
            <View style={{ flex: 1, gap: 6 }}>
              <View style={[styles.line, { width: `${w * 100}%`, backgroundColor: c.text }]} />
              <View style={[styles.line, { width: `${w * 60}%`, backgroundColor: c.border }]} />
            </View>
          </View>
        ))}
      </View>
      <View style={[styles.coin, { backgroundColor: c.primary, borderColor: c.background }]}>
        <AppText weight="semibold" color={c.onPrimary} style={{ fontSize: 30, lineHeight: 38 }}>
          ฿
        </AppText>
      </View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  big: { textAlign: 'center' },
  body: { textAlign: 'center', fontSize: 18, lineHeight: 27, paddingHorizontal: Spacing.sm },
  tiles: { flexDirection: 'row', justifyContent: 'center', gap: Spacing.sm, paddingBottom: Spacing.xxl },
  tile: { width: 92, paddingVertical: Spacing.lg, paddingHorizontal: Spacing.sm, borderRadius: Radius.md + 4, alignItems: 'center', gap: Spacing.sm },
  tileIcon: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  planWrap: { alignSelf: 'center', width: '82%', paddingBottom: Spacing.xxl * 1.5 },
  plan: { borderRadius: Radius.lg, padding: Spacing.xl, gap: Spacing.lg, transform: [{ rotate: '-6deg' }] },
  planRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 2, alignItems: 'center', justifyContent: 'center' },
  line: { height: 8, borderRadius: 4 },
  coin: {
    position: 'absolute',
    right: -8,
    bottom: Spacing.xl,
    width: 76,
    height: 76,
    borderRadius: 38,
    borderWidth: 5,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
