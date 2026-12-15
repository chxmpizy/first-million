/**
 * Plus screen (modal). Opened from the coach limit card ("Get Plus").
 *
 *   header        title + close
 *   PaywallStep   plan toggle, headline, saving line, perks (prices from the store offering)
 *   footer        price / trial line, buy button, auto-renew terms, Restore · Terms · Privacy
 *
 * States: already Plus · loading the offering · not available (no RevenueCat key, Expo Go, web,
 * or the store returned no packages) · ready to buy.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  PaywallLinks,
  PaywallPrice,
  PaywallStep,
  PaywallTerms,
  paywallCta,
  PillButton,
  usePaywall,
  type Plan,
} from '@/components/onboarding';
import { AppText, IconButton } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { usePlus } from '@/lib/purchases';

export default function PaywallScreen() {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const { plus, loading: plusLoading } = usePlus();
  const pw = usePaywall(() => router.back());
  const [plan, setPlan] = useState<Plan>('yearly');

  const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: Platform.OS === 'ios' ? Spacing.lg : insets.top + Spacing.lg,
          paddingHorizontal: Spacing.lg,
          paddingBottom: Spacing.xl,
        }}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <AppText variant="title" style={{ flex: 1 }}>
              {t('paywall_title')}
            </AppText>
            <IconButton icon="close" label={t('close')} onPress={close} />
          </View>

          {plus && !plusLoading ? (
            <AppText>{t('pw_have_plus')}</AppText>
          ) : (
            <PaywallStep plan={plan} onPlan={setPlan} offer={pw.offer} />
          )}
        </View>
      </ScrollView>

      {plus && !plusLoading ? null : (
        <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
          <View style={styles.inner}>
            {pw.loading ? (
              <ActivityIndicator color={c.text} style={{ marginVertical: Spacing.lg }} />
            ) : pw.offer ? (
              <>
                <PaywallPrice plan={plan} offer={pw.offer} />
                <PillButton label={paywallCta(t, pw.offer, plan)} onPress={() => pw.buy(plan)} loading={pw.buying} />
                <PaywallTerms plan={plan} offer={pw.offer} />
              </>
            ) : (
              <AppText muted style={styles.center}>
                {t('pw_unavailable')}
              </AppText>
            )}
            <PaywallLinks onRestore={pw.restore} restoring={pw.restoring} />
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.lg },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
  center: { textAlign: 'center' },
});
