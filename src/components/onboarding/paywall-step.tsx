import { useState } from 'react';
import { Linking, Platform, Pressable, StyleSheet, View } from 'react-native';

import { AppText, Icon, type IconName } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { PRIVACY_URL, TERMS_URL } from '@/lib/consent';
import { useI18n, type TKey } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import {
  buyPlus,
  isPendingPayment,
  restorePlus,
  usePlusOffer,
  usePlusRefresh,
  usePurchasesReady,
  type Pkg,
  type PlusOffer,
  type Trial,
} from '@/lib/purchases';

import type { Plan } from './onboarding-config';

/** Store packages + the yearly trial (if this user can get it); null while loading or unavailable */
export type Offer = PlusOffer & { trial: Trial | null };

const PERKS: { icon: IconName; key: string }[] = [
  { icon: 'chat', key: 'pw_f1' },
  { icon: 'plan', key: 'pw_f2' },
  { icon: 'check', key: 'pw_f3' },
];

/** The package for the chosen plan, falling back to the other one if the store only has one */
export function pkgFor(offer: Offer | null | undefined, plan: Plan): Pkg | null {
  if (!offer) return null;
  return (plan === 'yearly' ? offer.yearly : offer.monthly) ?? offer.yearly ?? offer.monthly;
}

/** The plan actually on sale for this choice (matches pkgFor) */
export function planFor(offer: Offer | null | undefined, plan: Plan): Plan {
  const p = pkgFor(offer, plan);
  return p && offer?.yearly === p ? 'yearly' : 'monthly';
}

/**
 * Plus screen body: plan toggle (when both plans are on sale), headline, saving line, perks.
 * Prices always come from the store (the offering); nothing is hard-coded.
 */
export function PaywallStep({ plan, onPlan, offer }: { plan: Plan; onPlan: (p: Plan) => void; offer: Offer | null }) {
  const c = useTheme();
  const { t } = useI18n();
  const both = !!offer?.monthly && !!offer?.yearly;
  const m = offer?.monthly?.product.price ?? 0;
  const y = offer?.yearly?.product.price ?? 0;
  const save = both && m > 0 && y > 0 ? Math.round((1 - y / (m * 12)) * 100) : 0;
  return (
    <>
      {both ? (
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
      ) : null}

      <AppText variant="display" style={{ marginTop: Spacing.xl }}>
        {t('pw_title_a')}
        {'\n'}
        {t('pw_title_b')}
      </AppText>
      {save > 0 ? (
        <AppText muted style={{ marginTop: Spacing.sm }}>
          {t('pw_sub', { p: save })}
        </AppText>
      ) : null}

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
                PLUS
              </AppText>
            </View>
          </View>
        ))}
      </View>
    </>
  );
}

function trialText(t: ReturnType<typeof useI18n>['t'], trial: Trial, price: string): string {
  const key: TKey = trial.unit === 'day' ? 'pw_trial_day' : trial.unit === 'month' ? 'pw_trial_month' : 'pw_trial_year';
  return t(key, { n: trial.count, y: price });
}

/** Price line (and the free-trial line on yearly) shown above the buy button */
export function PaywallPrice({ plan, offer }: { plan: Plan; offer: Offer }) {
  const { t } = useI18n();
  const pkg = pkgFor(offer, plan);
  if (!pkg) return null;
  const yearly = planFor(offer, plan) === 'yearly';
  const p = pkg.product;
  const text = yearly
    ? p.pricePerMonthString
      ? t('pw_price_year', { y: p.priceString, m: p.pricePerMonthString })
      : t('pw_price_year_only', { y: p.priceString })
    : t('pw_price_month', { m: p.priceString });
  return (
    <View style={{ marginBottom: Spacing.md, gap: 2 }}>
      {yearly && offer.trial ? (
        <AppText weight="semibold" style={[styles.center, { fontSize: 17 }]}>
          {trialText(t, offer.trial, p.priceString)}
        </AppText>
      ) : null}
      <AppText
        weight={yearly && offer.trial ? 'regular' : 'semibold'}
        muted={yearly && !!offer.trial}
        style={[styles.center, !(yearly && offer.trial) && { fontSize: 17 }]}>
        {text}
      </AppText>
    </View>
  );
}

/** Buy-button label for the chosen plan */
export function paywallCta(t: ReturnType<typeof useI18n>['t'], offer: Offer, plan: Plan): string {
  return planFor(offer, plan) === 'yearly' && offer.trial ? t('pw_cta_trial') : t('pw_cta');
}

/** Auto-renewal terms (App Store / Play rules): price and period, renewal, 24-hour cancel, manage link */
export function PaywallTerms({ plan, offer }: { plan: Plan; offer: Offer }) {
  const { t } = useI18n();
  const pkg = pkgFor(offer, plan);
  if (!pkg) return null;
  const yearly = planFor(offer, plan) === 'yearly';
  const vars = {
    price: pkg.product.priceString,
    period: t(yearly ? 'pw_per_year' : 'pw_per_month'),
    store: t(Platform.OS === 'android' ? 'pw_store_android' : 'pw_store_ios'),
  };
  return (
    <AppText variant="caption" style={[styles.center, { marginTop: Spacing.md }]}>
      {t(yearly && offer.trial ? 'pw_terms_trial' : 'pw_terms', vars)}
    </AppText>
  );
}

/** Restore purchases · Terms · Privacy (Terms / Privacy hidden until their URLs are set) */
export function PaywallLinks({ onRestore, restoring }: { onRestore: (() => void) | null; restoring: boolean }) {
  const c = useTheme();
  const { t } = useI18n();
  const links: { label: TKey; url: string }[] = [
    { label: 'consent_terms', url: TERMS_URL },
    { label: 'consent_privacy', url: PRIVACY_URL },
  ];
  return (
    <View style={styles.links}>
      {onRestore ? (
        <AppText
          variant="caption"
          weight="medium"
          color={c.text}
          accessibilityRole="button"
          accessibilityState={{ disabled: restoring }}
          onPress={restoring ? undefined : onRestore}
          style={[styles.link, restoring && { opacity: 0.4 }]}>
          {t('pw_restore')}
        </AppText>
      ) : null}
      {links.map((l) =>
        l.url ? (
          <AppText
            key={l.label}
            variant="caption"
            weight="medium"
            color={c.text}
            accessibilityRole="link"
            onPress={() => Linking.openURL(l.url)}
            style={styles.link}>
            {t(l.label)}
          </AppText>
        ) : null,
      )}
    </View>
  );
}

/**
 * Buy / restore state shared by the /paywall route and the last setup step.
 * `onPlus` runs once Plus is active (bought or restored). A cancelled purchase does nothing.
 */
export function usePaywall(onPlus: () => void) {
  const { t } = useI18n();
  const ready = usePurchasesReady();
  const offer = usePlusOffer();
  const refresh = usePlusRefresh();
  const [buying, setBuying] = useState(false);
  const [restoring, setRestoring] = useState(false);

  const data: Offer | null = offer.data && (offer.data.monthly || offer.data.yearly) ? offer.data : null;

  async function buy(plan: Plan) {
    const pkg = pkgFor(data, plan);
    if (!pkg || buying) return;
    setBuying(true);
    try {
      const ok = await buyPlus(pkg);
      if (ok) {
        refresh();
        onPlus();
      }
    } catch (e) {
      notify(t('paywall_title'), isPendingPayment(e) ? t('pw_pending') : t('pw_buy_failed'));
    } finally {
      setBuying(false);
    }
  }

  async function restore() {
    if (restoring) return;
    setRestoring(true);
    try {
      const ok = await restorePlus();
      refresh();
      if (ok) {
        notify(t('paywall_title'), t('pw_restored'));
        onPlus();
      } else notify(t('paywall_title'), t('pw_restore_none'));
    } catch {
      notify(t('paywall_title'), t('pw_restore_failed'));
    } finally {
      setRestoring(false);
    }
  }

  return {
    /** packages to sell; null while loading or when purchases aren't available */
    offer: data,
    loading: ready && offer.isLoading,
    available: ready && !!data,
    buying,
    restoring,
    buy,
    restore: ready ? restore : null,
  };
}

const styles = StyleSheet.create({
  toggle: { flexDirection: 'row', alignSelf: 'center', borderRadius: Radius.pill, padding: 4, marginTop: Spacing.sm },
  toggleItem: { paddingHorizontal: Spacing.xl, paddingVertical: Spacing.sm, borderRadius: Radius.pill },
  perks: { borderRadius: Radius.lg, marginTop: Spacing.xl, paddingHorizontal: Spacing.lg },
  perk: { flexDirection: 'row', alignItems: 'center', gap: Spacing.lg, paddingVertical: Spacing.lg },
  badge: { borderRadius: Radius.pill, paddingHorizontal: 10, paddingVertical: 3 },
  center: { textAlign: 'center' },
  links: { flexDirection: 'row', justifyContent: 'center', flexWrap: 'wrap', gap: Spacing.xl, marginTop: Spacing.md },
  link: { textDecorationLine: 'underline' },
});
