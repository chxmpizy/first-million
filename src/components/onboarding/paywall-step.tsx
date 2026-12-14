import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, type IconName } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { PAYWALL_PRICES, type Plan } from './onboarding-config';

const PERKS: { icon: IconName; key: string }[] = [
  { icon: 'sparkles', key: 'pw_f1' },
  { icon: 'clock', key: 'pw_f2' },
  { icon: 'chart', key: 'pw_f3' },
  { icon: 'home', key: 'pw_f4' },
];

/**
 * Pro plan screen. UI only for now: no purchase is made, both buttons just finish onboarding.
 * Wire to RevenueCat / StoreKit before showing it to real users.
 */
export function PaywallStep({ plan, onPlan }: { plan: Plan; onPlan: (p: Plan) => void }) {
  const c = useTheme();
  const { t } = useI18n();
  const save = Math.round((1 - PAYWALL_PRICES.yearly / (PAYWALL_PRICES.monthly * 12)) * 100);
  return (
    <>
      <View style={[styles.toggle, { backgroundColor: c.surface }]}>
        {(['monthly', 'yearly'] as Plan[]).map((p) => (
          <Pressable
            key={p}
            onPress={() => onPlan(p)}
            accessibilityRole="radio"
            accessibilityState={{ selected: plan === p }}
            style={[styles.toggleItem, plan === p && { backgroundColor: c.primary }]}>
            <AppText weight="medium" color={plan === p ? c.onPrimary : c.text}>
              {t(`pw_${p}` as TKey)}
            </AppText>
          </Pressable>
        ))}
      </View>

      <AppText variant="display" style={{ marginTop: Spacing.xl }}>
        {t('pw_title_a')}
        {'\n'}
        {t('pw_title_b')}
      </AppText>
      <AppText muted style={{ marginTop: Spacing.sm }}>
        {t('pw_sub', { p: save })}
      </AppText>

      <View style={[styles.perks, { backgroundColor: c.surface }]}>
        {PERKS.map((x, n) => (
          <View key={x.key} style={[styles.perk, n < PERKS.length - 1 && { borderBottomWidth: StyleSheet.hairlineWidth, borderColor: c.border }]}>
            <Icon name={x.icon} size={22} color={c.text} />
            <View style={{ flex: 1 }}>
              <AppText weight="semibold">{t(x.key as TKey)}</AppText>
              <AppText variant="caption">{t(`${x.key}_d` as TKey)}</AppText>
            </View>
            <View style={[styles.badge, { backgroundColor: c.primary }]}>
              <AppText variant="label" color={c.onPrimary} style={{ fontSize: 11 }}>
                PRO
              </AppText>
            </View>
          </View>
        ))}
      </View>
    </>
  );
}

/** Price line shown above the trial button */
export function PaywallPrice({ plan }: { plan: Plan }) {
  const { t } = useI18n();
  const y = PAYWALL_PRICES.yearly;
  const text =
    plan === 'yearly'
      ? t('pw_price_year', { y: `฿${y.toLocaleString('en-US')}`, m: `฿${Math.round(y / 12)}` })
      : t('pw_price_month', { m: `฿${PAYWALL_PRICES.monthly}` });
  return (
    <AppText weight="semibold" style={{ textAlign: 'center', fontSize: 17, marginBottom: Spacing.md }}>
      {text}
    </AppText>
  );
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', alignSelf: 'center', borderRadius: Radius.pill, padding: 4, marginTop: Spacing.sm },
  toggleItem: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, borderRadius: Radius.pill },
  perks: { borderRadius: Radius.lg, marginTop: Spacing.xl, paddingHorizontal: Spacing.lg },
  perk: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing.lg },
  badge: { borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
});
