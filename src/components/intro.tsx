import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeOut } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LangToggle } from '@/components/lang-toggle';
import { CategoryBadge } from '@/components/task-item';
import { AppText, Chip, Icon, IconButton, PressableScale, ProgressBar, type IconName } from '@/components/ui';
import { CategoryColors, Colors, Radius, Spacing } from '@/constants/theme';
import { DEFAULT_DEADLINE, STARTING_SAVINGS } from '@/data/roadmap';
import { ThemeOverride, useTheme } from '@/hooks/use-theme';
import { baht, daysBetween, parseDay } from '@/lib/date';
import { useI18n, type TKey } from '@/lib/i18n';

const STORAGE_KEY = 'fm.introSeen';

/** Whether the intro slides were already shown on this device */
export function useIntroSeen(): [boolean, () => void] {
  const [seen, setSeen] = useState(() => {
    try {
      return typeof localStorage !== 'undefined' && localStorage.getItem(STORAGE_KEY) === '1';
    } catch {
      return false;
    }
  });
  const mark = () => {
    setSeen(true);
    try {
      localStorage.setItem(STORAGE_KEY, '1');
    } catch {
      /* shows again next time, that's fine */
    }
  };
  return [seen, mark];
}

const SLIDES: { a: TKey; b: TKey; body: TKey }[] = [
  { a: 'intro1_a', b: 'intro1_b', body: 'intro1_body' },
  { a: 'intro2_a', b: 'intro2_b', body: 'intro2_body' },
  { a: 'intro3_a', b: 'intro3_b', body: 'intro3_body' },
];

/** Three slides shown before the first sign-in */
export function Intro({ onDone }: { onDone: () => void }) {
  const c = useTheme();
  const d = Colors.dark;
  const { t, lang, setLang } = useI18n();
  const insets = useSafeAreaInsets();
  const [i, setI] = useState(0);
  const last = i === SLIDES.length - 1;
  const s = SLIDES[i];
  const lh = lang === 'th' ? 54 : 44;

  return (
    <View style={{ flex: 1, backgroundColor: c.inverse }}>
      <View style={styles.inner}>
        <View style={[styles.hero, { backgroundColor: c.background, paddingTop: insets.top + Spacing.lg }]}>
          <View style={styles.topRow}>
            <LangToggle lang={lang} onChange={setLang} />
            {!last ? <Chip label={t('skip')} onPress={onDone} /> : null}
          </View>
          <Animated.View key={i} entering={FadeInDown.duration(420)} exiting={FadeOut.duration(150)} style={styles.visual}>
            {i === 0 ? <GoalVisual /> : i === 1 ? <PlanVisual /> : <NumbersVisual />}
          </Animated.View>
        </View>

        <View style={[styles.bottom, { paddingBottom: insets.bottom + Spacing.xl }]}>
          <Animated.View key={`t${i}`} entering={FadeIn.duration(350)} style={{ flex: 1 }}>
            <AppText variant="display" color={d.text} style={{ fontSize: 36, lineHeight: lh }}>
              {t(s.a)}
              {'\n'}
              <AppText variant="display" color={d.textSecondary} style={{ fontSize: 36, lineHeight: lh }}>
                {t(s.b)}
              </AppText>
            </AppText>
            <AppText color={d.textSecondary} style={{ marginTop: Spacing.md }}>
              {t(s.body)}
            </AppText>
          </Animated.View>

          <View style={styles.controls}>
            {i > 0 ? (
              <IconButton icon="arrowLeft" label={t('back')} tone="inverse" size={60} onPress={() => setI(i - 1)} />
            ) : (
              <View style={{ width: 60 }} />
            )}
            <View style={styles.dots}>
              {SLIDES.map((_, k) => (
                <View
                  key={k}
                  style={[styles.dot, { backgroundColor: k === i ? d.text : c.inverseSoft, width: k === i ? 22 : 8 }]}
                />
              ))}
            </View>
            {last ? (
              <ThemeOverride scheme="dark">
                <PressableScale
                  haptic
                  onPress={onDone}
                  accessibilityRole="button"
                  style={[styles.start, { backgroundColor: d.primary }]}>
                  <AppText weight="medium" color={d.onPrimary}>
                    {t('get_started')}
                  </AppText>
                  <Icon name="arrowRight" size={18} color={d.onPrimary} />
                </PressableScale>
              </ThemeOverride>
            ) : (
              <IconButton icon="arrowRight" label={t('next')} tone="accent" size={60} onPress={() => setI(i + 1)} />
            )}
          </View>
        </View>
      </View>
    </View>
  );
}

/* ---------- visuals (built from real UI pieces, no images) ---------- */

function GoalVisual() {
  const c = useTheme();
  const { t } = useI18n();
  const left = Math.max(0, daysBetween(new Date(), parseDay(DEFAULT_DEADLINE)));
  return (
    <View style={[styles.panel, { backgroundColor: c.surface }]}>
      <View style={styles.rowBetween}>
        <AppText variant="caption">{t('intro1_goal')}</AppText>
        <Chip label="฿1,000,000" tone="accent" />
      </View>
      <AppText variant="number" style={{ fontSize: 56, lineHeight: 64, marginTop: Spacing.md }}>
        {left.toLocaleString('en-US')}
      </AppText>
      <AppText muted style={{ marginBottom: Spacing.lg }}>
        {t('intro1_days')}
      </AppText>
      <ProgressBar value={STARTING_SAVINGS / 1_000_000 + 0.02} color={c.accent} height={12} />
      <View style={[styles.rowBetween, { marginTop: Spacing.sm }]}>
        <AppText variant="caption">{baht(STARTING_SAVINGS)}</AppText>
        <AppText variant="caption">฿1,000,000</AppText>
      </View>
    </View>
  );
}

function PlanVisual() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <View style={{ gap: Spacing.sm }}>
      <View style={[styles.task, { backgroundColor: c.inverse }]}>
        <View style={styles.rowBetween}>
          <View style={styles.inline}>
            <CategoryBadge category="deep" />
            <AppText variant="caption" color={c.inverseMuted}>
              06:15 – 07:45
            </AppText>
          </View>
          <Chip label={t('now')} tone="accent" />
        </View>
        <AppText weight="medium" color={c.onInverse} style={{ marginTop: Spacing.sm }}>
          {t('preview_2')}
        </AppText>
        {['45 min', '5 min', '40 min'].map((x, k) => (
          <View key={k} style={[styles.inline, { marginTop: 4 }]}>
            <View style={[styles.stepDot, { backgroundColor: CategoryColors.deep }]} />
            <AppText variant="caption" color={c.inverseMuted}>
              {x}
            </AppText>
          </View>
        ))}
      </View>
      <View style={[styles.task, { backgroundColor: c.surface, marginLeft: Spacing.xl }]}>
        <View style={styles.rowBetween}>
          <View style={styles.inline}>
            <CategoryBadge category="client" />
            <AppText variant="caption">18:30 – 19:00</AppText>
          </View>
          <Chip label={t('up_next')} style={{ backgroundColor: c.background }} />
        </View>
        <AppText weight="medium" style={{ marginTop: Spacing.sm }}>
          {t('preview_1')}
        </AppText>
      </View>
    </View>
  );
}

function NumbersVisual() {
  const c = useTheme();
  const { t } = useI18n();
  const rows: { icon: IconName; label: TKey; value: string; bg: string }[] = [
    { icon: 'chat', label: 'intro3_dms', value: '25', bg: CategoryColors.client },
    { icon: 'chart', label: 'income_month', value: '฿1,500', bg: c.accent },
    { icon: 'wallet', label: 'savings', value: baht(STARTING_SAVINGS), bg: CategoryColors.work },
  ];
  return (
    <View style={{ gap: Spacing.sm }}>
      {rows.map((r, k) => (
        <View key={r.label} style={[styles.stat, { backgroundColor: c.surface, marginLeft: k * 14 }]}>
          <View style={[styles.statIcon, { backgroundColor: r.bg }]}>
            <Icon name={r.icon} size={20} color={c.onAccent} />
          </View>
          <AppText muted style={{ flex: 1 }}>
            {t(r.label)}
          </AppText>
          <AppText variant="heading">{r.value}</AppText>
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  hero: {
    borderBottomLeftRadius: Radius.lg + 12,
    borderBottomRightRadius: Radius.lg + 12,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
  },
  topRow: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  visual: { marginTop: Spacing.xl, minHeight: 250, justifyContent: 'center' },
  panel: { borderRadius: Radius.lg, padding: Spacing.xl },
  rowBetween: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: Spacing.sm },
  inline: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm },
  task: { borderRadius: Radius.md + 4, padding: Spacing.lg },
  stepDot: { width: 6, height: 6, borderRadius: 3 },
  stat: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, paddingRight: Spacing.lg, borderRadius: Radius.pill },
  statIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  bottom: { flex: 1, paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl },
  controls: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', marginTop: Spacing.xl },
  dots: { flexDirection: 'row', gap: 6, alignItems: 'center' },
  dot: { height: 8, borderRadius: 4 },
  start: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, height: 60, paddingHorizontal: Spacing.xl, borderRadius: Radius.pill },
});
