/**
 * Plus subscriptions through RevenueCat (react-native-purchases).
 *
 * - configurePurchases(userId) runs once a user is signed in (root layout). It uses the Supabase user
 *   id as the RevenueCat app user id, so webhooks map straight to public.entitlements.
 * - Without an API key (EXPO_PUBLIC_RC_IOS_KEY / EXPO_PUBLIC_RC_ANDROID_KEY), in Expo Go (no native
 *   store) or on web, nothing is configured: every helper no-ops and the paywall shows "not available".
 * - logOutPurchases() runs on sign-out and account deletion (lib/account).
 * - usePlus() is a UI hint only. The server reads public.entitlements (written by revenuecat-webhook).
 */
import { useQuery, useQueryClient } from '@tanstack/react-query';
import Constants, { ExecutionEnvironment } from 'expo-constants';
import { useEffect, useSyncExternalStore } from 'react';
import { Platform } from 'react-native';
import Purchases, {
  INTRO_ELIGIBILITY_STATUS,
  PURCHASES_ERROR_CODE,
  type CustomerInfo,
  type PurchasesOfferings,
  type PurchasesPackage,
  type PurchasesStoreProduct,
} from 'react-native-purchases';

import { supabase } from '@/lib/supabase';
import { isPlus, type Entitlement } from '@shared/limits';
import { PLUS_ENTITLEMENT } from '@shared/revenuecat';

export type Pkg = PurchasesPackage;
export type PlusOffer = { monthly: Pkg | null; yearly: Pkg | null };
/** A free trial, e.g. { count: 7, unit: 'day' } */
export type Trial = { count: number; unit: 'day' | 'month' | 'year' };

const PRODUCT_MONTHLY = 'plus_monthly';
const PRODUCT_YEARLY = 'plus_yearly';

/* ---------- configuration ---------- */

/** The public SDK key for this platform, or null (web, or the key isn't set) */
export function rcApiKey(os: string, keys: { ios?: string; android?: string }): string | null {
  const k = os === 'ios' ? keys.ios : os === 'android' ? keys.android : undefined;
  return k ? k : null;
}

function isExpoGo(): boolean {
  return Constants.executionEnvironment === ExecutionEnvironment.StoreClient;
}

/** Purchases.configure ran (it must run only once per app launch) */
let sdkConfigured = false;
/** The signed-in user RevenueCat is set up for; null = not ready (no key, or signed out) */
let configuredFor: string | null = null;
/** A user whose Purchases.logIn is still in flight */
let pendingFor: string | null = null;
const listeners = new Set<() => void>();

function setConfigured(id: string | null) {
  configuredFor = id;
  listeners.forEach((l) => l());
}

/** True once RevenueCat is set up for a signed-in user */
export function purchasesReady(): boolean {
  return configuredFor !== null;
}

/**
 * Set up RevenueCat for this Supabase user (safe to call on every render / auth change).
 * No-op without an API key, in Expo Go and on web. A different user later logs in on the same instance.
 */
export function configurePurchases(userId: string): void {
  if (!userId || configuredFor === userId || pendingFor === userId) return;
  // read each variable by its full name so Expo inlines it at build time
  const key = rcApiKey(Platform.OS, {
    ios: process.env.EXPO_PUBLIC_RC_IOS_KEY,
    android: process.env.EXPO_PUBLIC_RC_ANDROID_KEY,
  });
  if (!key || isExpoGo()) return;
  try {
    if (!sdkConfigured) {
      Purchases.configure({ apiKey: key, appUserID: userId });
      sdkConfigured = true;
      setConfigured(userId);
      return;
    }
    // ready only once RevenueCat has switched to this user (a failed logIn leaves purchases unavailable;
    // a sign-out meanwhile clears pendingFor, so the old user is never marked ready)
    pendingFor = userId;
    Purchases.logIn(userId).then(
      () => {
        if (pendingFor !== userId) return;
        pendingFor = null;
        setConfigured(userId);
      },
      () => {
        if (pendingFor === userId) pendingFor = null;
      },
    );
  } catch {
    // a missing native module (or a bad key) must never crash the app: purchases stay unavailable
  }
}

/**
 * On sign-out and after account deletion: forget this user in RevenueCat so the next user on this
 * phone never sees their customer info. No-op when RevenueCat isn't set up; never throws.
 */
export async function logOutPurchases(): Promise<void> {
  pendingFor = null;
  if (!sdkConfigured || configuredFor === null) return;
  setConfigured(null);
  try {
    await Purchases.logOut();
  } catch {
    // already anonymous, or offline: the next logIn replaces the user anyway
  }
}

/** Re-renders when RevenueCat becomes ready (the paywall can sell only then) */
export function usePurchasesReady(): boolean {
  return useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    purchasesReady,
    () => false,
  );
}

/* ---------- pure helpers ---------- */

export function hasPlus(info: CustomerInfo | null | undefined): boolean {
  return !!info?.entitlements?.active?.[PLUS_ENTITLEMENT];
}

/** Monthly and yearly packages of the current offering (by package type, then by store product id) */
export function pickPlusPackages(o: PurchasesOfferings): PlusOffer {
  const cur = o.current;
  if (!cur) return { monthly: null, yearly: null };
  // Google Play ids look like "plus_yearly:base-plan"
  const byProduct = (id: string) =>
    cur.availablePackages.find((p) => p.product.identifier === id || p.product.identifier.startsWith(`${id}:`)) ?? null;
  return { monthly: cur.monthly ?? byProduct(PRODUCT_MONTHLY), yearly: cur.annual ?? byProduct(PRODUCT_YEARLY) };
}

function toTrial(unit: string, n: number): Trial | null {
  if (!(n > 0)) return null;
  if (unit === 'DAY') return { count: n, unit: 'day' };
  if (unit === 'WEEK') return { count: n * 7, unit: 'day' };
  if (unit === 'MONTH') return { count: n, unit: 'month' };
  if (unit === 'YEAR') return { count: n, unit: 'year' };
  return null;
}

/**
 * The product's free trial, if the user can get it. iOS: a free intro price (eligibility is checked
 * separately); Google Play: the default option's free phase (Play only offers it to eligible users).
 */
export function trialOf(p: PurchasesStoreProduct, eligible: boolean): Trial | null {
  if (!eligible) return null;
  const intro = p.introPrice;
  if (intro) return intro.price === 0 ? toTrial(intro.periodUnit, intro.periodNumberOfUnits) : null;
  const free = p.defaultOption?.freePhase?.billingPeriod;
  return free ? toTrial(free.unit, free.value) : null;
}

/* ---------- store calls ---------- */

/** The Plus packages to sell, or nulls when purchases aren't available */
export async function getPlusOfferings(): Promise<PlusOffer> {
  if (!purchasesReady()) return { monthly: null, yearly: null };
  return pickPlusPackages(await Purchases.getOfferings());
}

/** Buy a package. true = Plus is active now; false = the user cancelled. Other failures throw. */
export async function buyPlus(pkg: Pkg): Promise<boolean> {
  if (!purchasesReady()) return false;
  try {
    const { customerInfo } = await Purchases.purchasePackage(pkg);
    return hasPlus(customerInfo);
  } catch (e) {
    const err = e as { code?: string; userCancelled?: boolean | null };
    if (err?.userCancelled || err?.code === PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR) return false;
    throw e;
  }
}

/** Restore earlier purchases for this store account. true = Plus is active */
export async function restorePlus(): Promise<boolean> {
  if (!purchasesReady()) return false;
  return hasPlus(await Purchases.restorePurchases());
}

/** True when the error is a payment waiting for approval (Ask to Buy, pending card) */
export function isPendingPayment(e: unknown): boolean {
  return (e as { code?: string })?.code === PURCHASES_ERROR_CODE.PAYMENT_PENDING_ERROR;
}

/* ---------- hooks ---------- */

export const entitlementKey = ['entitlement'] as const;
const customerKey = ['rc-customer'] as const;
const offerKey = ['rc-offer'] as const;

/** The user's Plus entitlement row (written only by the RevenueCat webhook); null = never subscribed */
export function useEntitlement() {
  return useQuery({
    queryKey: entitlementKey,
    queryFn: async (): Promise<Entitlement | null> => {
      const res = await supabase.from('entitlements').select('plus, expires_at').maybeSingle();
      if (res.error) throw new Error(res.error.message);
      return res.data as Entitlement | null;
    },
  });
}

/**
 * Plus for display: RevenueCat customer info first (instant after a purchase), else the
 * entitlements row. The server only trusts the row.
 */
export function usePlus(): { plus: boolean; loading: boolean } {
  const ready = usePurchasesReady();
  const qc = useQueryClient();
  const ent = useEntitlement();
  const rc = useQuery({
    queryKey: customerKey,
    enabled: ready,
    retry: false,
    queryFn: () => Purchases.getCustomerInfo(),
  });

  useEffect(() => {
    if (!ready) return;
    const listener = (info: CustomerInfo) => {
      qc.setQueryData(customerKey, info);
      qc.invalidateQueries({ queryKey: entitlementKey });
    };
    Purchases.addCustomerInfoUpdateListener(listener);
    return () => {
      Purchases.removeCustomerInfoUpdateListener(listener);
    };
  }, [ready, qc]);

  if (ready && rc.data) return { plus: hasPlus(rc.data), loading: false };
  const rcPending = ready && rc.isLoading;
  if (rcPending || ent.isLoading) return { plus: false, loading: true };
  return { plus: isPlus(ent.data ?? null, new Date()), loading: false };
}

/** The packages to show on the paywall, with the yearly trial if this user is eligible */
export function usePlusOffer() {
  const ready = usePurchasesReady();
  return useQuery({
    queryKey: offerKey,
    enabled: ready,
    staleTime: 5 * 60_000,
    queryFn: async (): Promise<PlusOffer & { trial: Trial | null }> => {
      const offer = await getPlusOfferings();
      let trial: Trial | null = null;
      if (offer.yearly) {
        let eligible = true;
        if (Platform.OS === 'ios') {
          const id = offer.yearly.product.identifier;
          const res = await Purchases.checkTrialOrIntroductoryPriceEligibility([id]).catch(() => ({}));
          const status = (res as Record<string, { status: INTRO_ELIGIBILITY_STATUS } | undefined>)[id]?.status;
          // show the trial only when Apple confirms it (never promise a trial the user won't get)
          eligible = status === INTRO_ELIGIBILITY_STATUS.INTRO_ELIGIBILITY_STATUS_ELIGIBLE;
        }
        trial = trialOf(offer.yearly.product, eligible);
      }
      return { ...offer, trial };
    },
  });
}

/** After a purchase or restore: show the new state now and re-read the server row */
export function usePlusRefresh() {
  const qc = useQueryClient();
  return () => {
    qc.invalidateQueries({ queryKey: customerKey });
    qc.invalidateQueries({ queryKey: entitlementKey });
  };
}
