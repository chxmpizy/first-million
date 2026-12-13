import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { StepBody } from './step-body';

/** Step 6: three promises, a reminder of your reasons, and any save error */
export function CommitStep({ reasons, note, error }: { reasons: string[]; note: string; error?: string }) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <StepBody title={t('ob_commit_title')} body={t('ob_commit_body')}>
      <Card tone="inverse">
        {(['commit_1', 'commit_2', 'commit_3'] as TKey[]).map((k, n) => (
          <Animated.View key={k} entering={FadeInDown.delay(150 + n * 180).duration(350)} style={styles.promise}>
            <View style={[styles.promiseNum, { backgroundColor: c.accent }]}>
              <AppText variant="label" color={c.onAccent}>
                {n + 1}
              </AppText>
            </View>
            <AppText variant="heading" color={c.onInverse} style={{ flex: 1 }}>
              {t(k)}
            </AppText>
          </Animated.View>
        ))}
      </Card>
      {reasons.length || note.trim() ? (
        <Card tone="accent">
          <AppText variant="caption">{t('remember_why')}</AppText>
          <AppText weight="medium">
            {[...reasons.map((r) => t(`why_${r}` as TKey)), note.trim() ? `“${note.trim()}”` : null]
              .filter(Boolean)
              .join(' · ')}
          </AppText>
        </Card>
      ) : null}
      {error ? <AppText color={c.danger}>{error}</AppText> : null}
    </StepBody>
  );
}

const styles = StyleSheet.create({
  promise: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm },
  promiseNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
});
