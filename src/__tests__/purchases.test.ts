import { afterEach, beforeAll, describe, expect, jest, test } from '@jest/globals';

import Purchases, { PURCHASES_ERROR_CODE } from 'react-native-purchases';

import {
  buyPlus,
  configurePurchases,
  logOutPurchases,
  hasPlus,
  pickPlusPackages,
  purchasesReady,
  rcApiKey,
  restorePlus,
  trialOf,
  type Pkg,
} from '@/lib/purchases';

jest.mock('@/lib/supabase', () => ({ supabase: {} }));

const IOS_KEY = process.env.EXPO_PUBLIC_RC_IOS_KEY;
const ANDROID_KEY = process.env.EXPO_PUBLIC_RC_ANDROID_KEY;

afterEach(() => {
  process.env.EXPO_PUBLIC_RC_IOS_KEY = IOS_KEY;
  process.env.EXPO_PUBLIC_RC_ANDROID_KEY = ANDROID_KEY;
  jest.restoreAllMocks();
});

const flush = () => new Promise((r) => setTimeout(r, 0));

function pkg(id: string, type: string, product: Record<string, unknown> = {}): Pkg {
  return {
    identifier: id,
    packageType: type,
    product: { identifier: id === '$rc_annual' ? 'plus_yearly' : 'plus_monthly', introPrice: null, defaultOption: null, ...product },
  } as unknown as Pkg;
}

test('rcApiKey picks the key for the platform, null when missing or on web', () => {
  expect(rcApiKey('ios', { ios: 'appl_x', android: 'goog_y' })).toBe('appl_x');
  expect(rcApiKey('android', { ios: 'appl_x', android: 'goog_y' })).toBe('goog_y');
  expect(rcApiKey('ios', { ios: '', android: 'goog_y' })).toBeNull();
  expect(rcApiKey('ios', { ios: undefined, android: undefined })).toBeNull();
  expect(rcApiKey('web', { ios: 'appl_x', android: 'goog_y' })).toBeNull();
});

test('configurePurchases is a no-op without an API key', () => {
  delete process.env.EXPO_PUBLIC_RC_IOS_KEY;
  delete process.env.EXPO_PUBLIC_RC_ANDROID_KEY;
  const spy = jest.spyOn(Purchases, 'configure');
  expect(() => configurePurchases('3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f')).not.toThrow();
  expect(spy).not.toHaveBeenCalled();
  expect(purchasesReady()).toBe(false);
});

test('purchase helpers do nothing when purchases are not configured', async () => {
  const restore = jest.spyOn(Purchases, 'restorePurchases');
  await expect(restorePlus()).resolves.toBe(false);
  expect(restore).not.toHaveBeenCalled();
});

test('hasPlus reads the active plus entitlement', () => {
  expect(hasPlus(null)).toBe(false);
  expect(hasPlus({ entitlements: { active: {} } } as never)).toBe(false);
  expect(hasPlus({ entitlements: { active: { plus: { isActive: true } } } } as never)).toBe(true);
});

test('pickPlusPackages uses the monthly / annual packages of the current offering', () => {
  const m = pkg('$rc_monthly', 'MONTHLY');
  const y = pkg('$rc_annual', 'ANNUAL');
  expect(pickPlusPackages({ current: { monthly: m, annual: y, availablePackages: [m, y] } } as never)).toEqual({
    monthly: m,
    yearly: y,
  });
});

test('pickPlusPackages falls back to product ids, and to nulls with no offering', () => {
  const m = pkg('custom_m', 'CUSTOM', { identifier: 'plus_monthly' });
  const y = pkg('custom_y', 'CUSTOM', { identifier: 'plus_yearly:yearly' });
  expect(
    pickPlusPackages({ current: { monthly: null, annual: null, availablePackages: [m, y] } } as never),
  ).toEqual({ monthly: m, yearly: y });
  expect(pickPlusPackages({ current: null } as never)).toEqual({ monthly: null, yearly: null });
});

test('trialOf reads a free iOS intro offer', () => {
  const p = pkg('$rc_annual', 'ANNUAL', { introPrice: { price: 0, periodUnit: 'WEEK', periodNumberOfUnits: 1, cycles: 1 } });
  expect(trialOf(p.product, true)).toEqual({ count: 7, unit: 'day' });
  // not eligible (already used a trial)
  expect(trialOf(p.product, false)).toBeNull();
});

test('trialOf ignores paid intro offers', () => {
  const p = pkg('$rc_annual', 'ANNUAL', { introPrice: { price: 29, periodUnit: 'MONTH', periodNumberOfUnits: 1, cycles: 1 } });
  expect(trialOf(p.product, true)).toBeNull();
});

test('trialOf reads a Google Play free phase', () => {
  const p = pkg('$rc_annual', 'ANNUAL', {
    defaultOption: { freePhase: { billingPeriod: { unit: 'DAY', value: 7, iso8601: 'P7D' } } },
  });
  expect(trialOf(p.product, true)).toEqual({ count: 7, unit: 'day' });
  const none = pkg('$rc_annual', 'ANNUAL');
  expect(trialOf(none.product, true)).toBeNull();
});

describe('when configured', () => {
  beforeAll(() => {
    process.env.EXPO_PUBLIC_RC_IOS_KEY = 'appl_test';
    process.env.EXPO_PUBLIC_RC_ANDROID_KEY = 'goog_test';
  });

  test('configure uses the Supabase user id as appUserID', () => {
    const spy = jest.spyOn(Purchases, 'configure');
    configurePurchases('3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f');
    expect(spy).toHaveBeenCalledWith({ apiKey: 'appl_test', appUserID: '3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f' });
    expect(purchasesReady()).toBe(true);
    // same user again: no second configure
    configurePurchases('3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f');
    expect(spy).toHaveBeenCalledTimes(1);
  });

  test('a different user logs in instead of configuring again', () => {
    const configure = jest.spyOn(Purchases, 'configure');
    const logIn = jest.spyOn(Purchases, 'logIn');
    configurePurchases('9a8b7c6d-1e2f-4a3b-8c4d-5e6f7a8b9c0d');
    expect(configure).not.toHaveBeenCalled();
    expect(logIn).toHaveBeenCalledWith('9a8b7c6d-1e2f-4a3b-8c4d-5e6f7a8b9c0d');
  });

  test('logOutPurchases logs out; the same user signing back in logs in again', async () => {
    const logOut = jest.spyOn(Purchases, 'logOut');
    const configure = jest.spyOn(Purchases, 'configure');
    const logIn = jest.spyOn(Purchases, 'logIn');
    await logOutPurchases();
    expect(logOut).toHaveBeenCalledTimes(1);
    expect(purchasesReady()).toBe(false);
    // a second sign-out is a no-op
    await logOutPurchases();
    expect(logOut).toHaveBeenCalledTimes(1);
    configurePurchases('9a8b7c6d-1e2f-4a3b-8c4d-5e6f7a8b9c0d');
    expect(configure).not.toHaveBeenCalled();
    expect(logIn).toHaveBeenCalledWith('9a8b7c6d-1e2f-4a3b-8c4d-5e6f7a8b9c0d');
    // ready only once logIn has resolved
    expect(purchasesReady()).toBe(false);
    await flush();
    expect(purchasesReady()).toBe(true);
  });

  test('a failed logIn leaves purchases not ready', async () => {
    await logOutPurchases();
    jest.spyOn(Purchases, 'logIn').mockRejectedValueOnce(new Error('offline'));
    configurePurchases('11111111-1111-4111-8111-111111111111');
    await flush();
    expect(purchasesReady()).toBe(false);
  });

  test('signing out while logIn is in flight never marks the old user ready', async () => {
    let resolve: () => void = () => {};
    jest.spyOn(Purchases, 'logIn').mockImplementationOnce(
      () => new Promise((r) => (resolve = () => r({ customerInfo: {}, created: false } as never))),
    );
    configurePurchases('22222222-2222-4222-8222-222222222222');
    await logOutPurchases();
    resolve();
    await flush();
    expect(purchasesReady()).toBe(false);
  });

  test('logOutPurchases swallows RevenueCat errors', async () => {
    jest.spyOn(Purchases, 'logOut').mockRejectedValue(new Error('anonymous'));
    configurePurchases('9a8b7c6d-1e2f-4a3b-8c4d-5e6f7a8b9c0d');
    await flush();
    await expect(logOutPurchases()).resolves.toBeUndefined();
    expect(purchasesReady()).toBe(false);
    configurePurchases('9a8b7c6d-1e2f-4a3b-8c4d-5e6f7a8b9c0d');
    await flush();
  });

  test('buyPlus returns true when the plus entitlement is active', async () => {
    jest.spyOn(Purchases, 'purchasePackage').mockResolvedValue({
      customerInfo: { entitlements: { active: { plus: {} } } },
    } as never);
    await expect(buyPlus(pkg('$rc_annual', 'ANNUAL'))).resolves.toBe(true);
  });

  test('buyPlus returns false when the user cancels', async () => {
    jest
      .spyOn(Purchases, 'purchasePackage')
      .mockRejectedValue({ code: PURCHASES_ERROR_CODE.PURCHASE_CANCELLED_ERROR, userCancelled: true });
    await expect(buyPlus(pkg('$rc_annual', 'ANNUAL'))).resolves.toBe(false);
  });

  test('buyPlus rethrows other errors', async () => {
    jest.spyOn(Purchases, 'purchasePackage').mockRejectedValue(new Error('network'));
    await expect(buyPlus(pkg('$rc_annual', 'ANNUAL'))).rejects.toThrow('network');
  });

  test('restorePlus reports whether plus came back', async () => {
    jest.spyOn(Purchases, 'restorePurchases').mockResolvedValue({ entitlements: { active: {} } } as never);
    await expect(restorePlus()).resolves.toBe(false);
    jest.spyOn(Purchases, 'restorePurchases').mockResolvedValue({ entitlements: { active: { plus: {} } } } as never);
    await expect(restorePlus()).resolves.toBe(true);
  });
});
