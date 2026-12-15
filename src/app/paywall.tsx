/**
 * Paywall (modal). Placeholder so the coach's "Get Plus" button has somewhere to go;
 * Task 14 replaces it with the real RevenueCat paywall.
 */
import { router } from 'expo-router';
import { Platform, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, IconButton } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

export default function PaywallScreen() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <View
      style={{
        flex: 1,
        backgroundColor: c.background,
        paddingTop: Platform.OS === 'ios' ? Spacing.lg : insets.top + Spacing.lg,
        paddingHorizontal: Spacing.lg,
      }}>
      <View style={styles.inner}>
        <View style={styles.header}>
          <AppText variant="title" style={{ flex: 1 }}>
            {t('paywall_title')}
          </AppText>
          <IconButton icon="close" label={t('close')} onPress={() => router.back()} />
        </View>
        <AppText>{t('paywall_soon')}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.xl },
});
