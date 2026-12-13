import { StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

/** Back button, segmented progress bar, and a close button when replaying */
export function OnboardingTopBar({
  step,
  count,
  onBack,
  onClose,
}: {
  /** 0-based index of the current step */
  step: number;
  count: number;
  onBack: () => void;
  /** only when replaying from Plan → Settings */
  onClose?: () => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.top, { paddingTop: insets.top + Spacing.md }]}>
      <View style={styles.topInner}>
        {step > 0 ? (
          <IconButton icon="arrowLeft" label={t('back')} size={44} onPress={onBack} />
        ) : (
          <View style={{ width: 44 }} />
        )}
        <View style={styles.progress}>
          {Array.from({ length: count }, (_, k) => (
            <View key={k} style={[styles.seg, { backgroundColor: k <= step ? c.primary : c.surfaceMuted }]} />
          ))}
        </View>
        {onClose ? (
          <IconButton icon="close" label={t('close')} size={44} onPress={onClose} />
        ) : (
          <View style={{ width: 44 }} />
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: Spacing.lg },
  topInner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  progress: { flex: 1, flexDirection: 'row', gap: 4 },
  seg: { flex: 1, height: 4, borderRadius: 2 },
});
