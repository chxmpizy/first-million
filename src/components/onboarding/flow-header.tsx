import { Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Icon } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

/** Thin top row: back chevron on the left, Skip (or close) on the right. Either side can be empty */
export function FlowHeader({
  onBack,
  onSkip,
  onClose,
}: {
  onBack?: () => void;
  onSkip?: () => void;
  onClose?: () => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View style={[styles.row, { paddingTop: insets.top + Spacing.sm }]}>
      {onBack ? (
        <Pressable onPress={onBack} accessibilityRole="button" accessibilityLabel={t('back')} hitSlop={12} style={styles.side}>
          <View style={{ transform: [{ rotate: '180deg' }] }}>
            <Icon name="chevronRight" size={20} color={c.textSecondary} />
          </View>
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}
      {onSkip ? (
        <Pressable onPress={onSkip} accessibilityRole="button" hitSlop={12} style={[styles.side, styles.right]}>
          <AppText weight="medium" muted>
            {t('skip')}
          </AppText>
        </Pressable>
      ) : onClose ? (
        <Pressable onPress={onClose} accessibilityRole="button" accessibilityLabel={t('close')} hitSlop={12} style={[styles.side, styles.right]}>
          <Icon name="close" size={18} color={c.textSecondary} />
        </Pressable>
      ) : (
        <View style={styles.side} />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: Spacing.lg,
    width: '100%',
    maxWidth: MaxContentWidth,
    alignSelf: 'center',
  },
  side: { minWidth: 44, height: 44, justifyContent: 'center' },
  right: { alignItems: 'flex-end' },
});
