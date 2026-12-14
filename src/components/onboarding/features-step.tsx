import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText, Icon, type IconName } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

const ROWS: { icon: IconName; key: 'plan' | 'money' | 'coach' | 'goals' }[] = [
  { icon: 'weeks', key: 'plan' },
  { icon: 'wallet', key: 'money' },
  { icon: 'sparkles', key: 'coach' },
  { icon: 'goals', key: 'goals' },
];

/** "Your first million starts here": the four parts of the app, one row each */
export function FeaturesStep() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <>
      <AppText variant="title" style={styles.title}>
        {t('feat_title_a')}
        {t('feat_title_b')}
      </AppText>
      <View style={{ marginTop: Spacing.xl }}>
        {ROWS.map((r, n) => (
          <Animated.View
            key={r.key}
            entering={FadeInDown.delay(120 + n * 120).duration(380)}
            style={[styles.row, n < ROWS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>
            <View style={[styles.tile, { backgroundColor: c.primary }]}>
              <Icon name={r.icon} size={30} color={c.onPrimary} />
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="heading" style={{ fontSize: 19, lineHeight: 26 }}>
                {t(`feat_${r.key}` as TKey)}
              </AppText>
              <AppText muted style={{ marginTop: 2 }}>
                {t(`feat_${r.key}_d` as TKey)}
              </AppText>
            </View>
          </Animated.View>
        ))}
      </View>
    </>
  );
}

const styles = StyleSheet.create({
  title: { textAlign: 'center', marginTop: Spacing.lg, paddingHorizontal: Spacing.md },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing.md },
  tile: { width: 76, height: 76, borderRadius: Radius.md + 2, alignItems: 'center', justifyContent: 'center' },
});
