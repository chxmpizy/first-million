import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { LangToggle } from '@/components/lang-toggle';
import { PillButton } from '@/components/onboarding/pill';
import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

const STORAGE_KEY = 'fm.introSeen';

/** Whether the welcome screen was already shown on this device */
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

/** Welcome screen before the first sign-in: wordmark, tagline, line drawing, Begin */
export function Intro({ onDone }: { onDone: () => void }) {
  const c = useTheme();
  const { t, lang, setLang } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <View style={[styles.inner, { paddingTop: insets.top + Spacing.md, paddingBottom: insets.bottom + Spacing.lg }]}>
        <View style={styles.top}>
          <LangToggle lang={lang} onChange={setLang} />
        </View>

        <Animated.View entering={FadeIn.duration(600)} style={styles.words}>
          <AppText weight="semibold" style={styles.brand}>
            first million.
          </AppText>
          <AppText weight="regular" style={[styles.tag, { lineHeight: lang === 'th' ? 44 : 36 }]}>
            {t('welcome_tag')}
          </AppText>
        </Animated.View>

        <Animated.View entering={FadeInUp.delay(200).duration(700)} style={styles.art}>
          <GrowthDrawing />
        </Animated.View>

        <PillButton label={t('begin')} onPress={onDone} />
      </View>
    </View>
  );
}

/**
 * Line drawing made of plain views: outlined bars rising left to right,
 * a solid coin resting on the tallest, and a ground line.
 */
function GrowthDrawing() {
  const c = useTheme();
  const bars = [46, 78, 118, 168, 230];
  return (
    <View style={styles.drawing}>
      <View style={styles.bars}>
        {bars.map((h, n) => (
          <View key={n} style={{ alignItems: 'center' }}>
            {n === bars.length - 1 ? (
              <View style={[styles.coin, { backgroundColor: c.primary }]}>
                <AppText weight="semibold" color={c.onPrimary} style={{ fontSize: 26, lineHeight: 32 }}>
                  ฿
                </AppText>
              </View>
            ) : null}
            <View style={[styles.bar, { height: h, borderColor: c.text }]} />
          </View>
        ))}
      </View>
      <View style={[styles.ground, { backgroundColor: c.text }]} />
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center', paddingHorizontal: Spacing.lg },
  top: { flexDirection: 'row', justifyContent: 'flex-end' },
  words: { alignItems: 'center', marginTop: Spacing.xxl * 1.5 },
  brand: { fontSize: 34, lineHeight: 42, letterSpacing: -1 },
  tag: { fontSize: 28, textAlign: 'center', marginTop: Spacing.lg },
  art: { flex: 1, justifyContent: 'flex-end', paddingBottom: Spacing.xxl },
  drawing: { alignSelf: 'center', width: '78%' },
  bars: { flexDirection: 'row', alignItems: 'flex-end', justifyContent: 'space-between' },
  bar: { width: 34, borderWidth: 2, borderBottomWidth: 0, borderTopLeftRadius: 17, borderTopRightRadius: 17 },
  coin: { width: 54, height: 54, borderRadius: 27, alignItems: 'center', justifyContent: 'center', marginBottom: 8 },
  ground: { height: 2, borderRadius: 1, marginHorizontal: -Spacing.lg },
});
