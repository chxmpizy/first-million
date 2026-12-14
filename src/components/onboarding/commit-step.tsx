import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { StepBody } from './step-body';

/** Three promises for bad days, and a reminder of your reasons */
export function CommitStep({ reasons, note }: { reasons: string[]; note: string }) {
  const c = useTheme();
  const { t } = useI18n();
  const why = [...reasons.map((r) => t(`why_${r}` as TKey)), note.trim() ? `“${note.trim()}”` : null].filter(Boolean);
  return (
    <StepBody title={t('ob_commit_title')} body={t('ob_commit_body')}>
      {(['commit_1', 'commit_2', 'commit_3'] as TKey[]).map((k, n) => (
        <Animated.View
          key={k}
          entering={FadeInDown.delay(150 + n * 180).duration(350)}
          style={[styles.promise, { backgroundColor: n === 0 ? c.primary : c.surface }]}>
          <View style={[styles.num, { borderColor: n === 0 ? c.onPrimary : c.text }]}>
            <AppText variant="label" color={n === 0 ? c.onPrimary : c.text}>
              {n + 1}
            </AppText>
          </View>
          <AppText weight="medium" color={n === 0 ? c.onPrimary : c.text} style={{ flex: 1 }}>
            {t(k)}
          </AppText>
        </Animated.View>
      ))}
      {why.length ? (
        <View style={{ marginTop: Spacing.lg, paddingHorizontal: Spacing.lg }}>
          <AppText variant="caption" style={{ textAlign: 'center' }}>
            {t('remember_why')}
          </AppText>
          <AppText weight="medium" style={{ textAlign: 'center', marginTop: 2 }}>
            {why.join(' · ')}
          </AppText>
        </View>
      ) : null}
    </StepBody>
  );
}

const styles = StyleSheet.create({
  promise: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, minHeight: 62, borderRadius: 31, paddingHorizontal: Spacing.xl },
  num: { width: 28, height: 28, borderRadius: 14, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
