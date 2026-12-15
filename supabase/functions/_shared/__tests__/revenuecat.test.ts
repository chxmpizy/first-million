import { authMatches, entitlementFromEvent, isUuid, mergeEntitlement, transferIds, type EntitlementRow } from '../revenuecat';

const USER = '3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f';
const EXP = Date.parse('2027-01-15T00:00:00Z');

function ev(type: string, extra: Record<string, unknown> = {}) {
  return {
    type,
    app_user_id: USER,
    product_id: 'plus_yearly',
    expiration_at_ms: EXP,
    entitlement_ids: ['plus'],
    ...extra,
  };
}

test('INITIAL_PURCHASE grants plus until expiration', () => {
  expect(entitlementFromEvent(ev('INITIAL_PURCHASE'))).toEqual({
    user_id: USER,
    plus: true,
    product_id: 'plus_yearly',
    expires_at: '2027-01-15T00:00:00.000Z',
  });
});

test.each(['RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'BILLING_ISSUE'])('%s keeps plus until expiration', (type) => {
  const r = entitlementFromEvent(ev(type));
  expect(r?.plus).toBe(true);
  expect(r?.expires_at).toBe('2027-01-15T00:00:00.000Z');
});

test('CANCELLATION keeps plus until expiration', () => {
  expect(entitlementFromEvent(ev('CANCELLATION'))).toEqual({
    user_id: USER,
    plus: true,
    product_id: 'plus_yearly',
    expires_at: '2027-01-15T00:00:00.000Z',
  });
});

test('EXPIRATION sets plus false', () => {
  expect(entitlementFromEvent(ev('EXPIRATION'))).toEqual({
    user_id: USER,
    plus: false,
    product_id: 'plus_yearly',
    expires_at: '2027-01-15T00:00:00.000Z',
  });
});

test('TEST event returns null', () => {
  expect(entitlementFromEvent(ev('TEST'))).toBeNull();
});

test('other event types return null', () => {
  for (const type of ['TRANSFER', 'SUBSCRIPTION_PAUSED', 'NON_RENEWING_PURCHASE', 'TEMPORARY_ENTITLEMENT_GRANT']) {
    expect(entitlementFromEvent(ev(type))).toBeNull();
  }
});

test('an event without the plus entitlement returns null', () => {
  expect(entitlementFromEvent(ev('INITIAL_PURCHASE', { entitlement_ids: ['other'] }))).toBeNull();
  expect(entitlementFromEvent(ev('EXPIRATION', { entitlement_ids: [] }))).toBeNull();
  expect(entitlementFromEvent(ev('RENEWAL', { entitlement_ids: undefined }))).toBeNull();
});

test('anonymous or non-uuid app user ids return null', () => {
  expect(entitlementFromEvent(ev('INITIAL_PURCHASE', { app_user_id: '$RCAnonymousID:abc123' }))).toBeNull();
  expect(entitlementFromEvent(ev('INITIAL_PURCHASE', { app_user_id: '' }))).toBeNull();
});

test('missing expiration means no end date; missing product is null', () => {
  const r = entitlementFromEvent(ev('INITIAL_PURCHASE', { expiration_at_ms: null, product_id: undefined }));
  expect(r).toEqual({ user_id: USER, plus: true, product_id: null, expires_at: null });
});

test('isUuid', () => {
  expect(isUuid(USER)).toBe(true);
  expect(isUuid(USER.toUpperCase())).toBe(true);
  expect(isUuid('$RCAnonymousID:3f1c2b4a9d8e4f7a8b6c1a2b3c4d5e6f')).toBe(false);
  expect(isUuid('not-a-uuid')).toBe(false);
});

/* ---------- mergeEntitlement: stale events never undo newer state ---------- */

const row = (plus: boolean, expires_at: string | null): EntitlementRow => ({
  user_id: USER,
  plus,
  product_id: 'plus_yearly',
  expires_at,
});

test('merge: no stored row writes the event', () => {
  const next = row(true, '2027-01-15T00:00:00.000Z');
  expect(mergeEntitlement(null, next, 'INITIAL_PURCHASE')).toEqual(next);
});

test('merge: stale EXPIRATION does not turn off a later renewal', () => {
  const stored = row(true, '2027-02-15T00:00:00.000Z');
  const stale = row(false, '2027-01-15T00:00:00.000Z');
  expect(mergeEntitlement(stored, stale, 'EXPIRATION')).toBeNull();
});

test('merge: EXPIRATION at or after the stored end turns plus off', () => {
  const stored = row(true, '2027-01-15T00:00:00.000Z');
  const exp = row(false, '2027-01-15T00:00:00.000Z');
  expect(mergeEntitlement(stored, exp, 'EXPIRATION')).toEqual(exp);
  expect(mergeEntitlement(row(true, null), exp, 'EXPIRATION')).toEqual(exp);
});

test('merge: an older RENEWAL keeps the later stored expiry', () => {
  const stored = row(true, '2027-02-15T00:00:00.000Z');
  const older = row(true, '2027-01-15T00:00:00.000Z');
  expect(mergeEntitlement(stored, older, 'RENEWAL')).toEqual({ ...older, expires_at: '2027-02-15T00:00:00.000Z' });
});

test('merge: a newer RENEWAL extends the expiry', () => {
  const stored = row(true, '2027-01-15T00:00:00.000Z');
  const newer = row(true, '2027-02-15T00:00:00.000Z');
  expect(mergeEntitlement(stored, newer, 'RENEWAL')).toEqual(newer);
});

test('merge: CANCELLATION (e.g. a refund) may shorten the expiry', () => {
  const stored = row(true, '2027-02-15T00:00:00.000Z');
  const refund = row(true, '2026-12-20T00:00:00.000Z');
  expect(mergeEntitlement(stored, refund, 'CANCELLATION')).toEqual(refund);
});

test('merge: a purchase after expiry turns plus back on', () => {
  const stored = row(false, '2026-12-01T00:00:00.000Z');
  const buy = row(true, '2027-12-20T00:00:00.000Z');
  expect(mergeEntitlement(stored, buy, 'INITIAL_PURCHASE')).toEqual(buy);
});

/* ---------- authMatches ---------- */

test('authMatches compares the bearer secret', () => {
  expect(authMatches('Bearer s3cret', 's3cret')).toBe(true);
  expect(authMatches('Bearer s3creT', 's3cret')).toBe(false);
  expect(authMatches('Bearer s3cret2', 's3cret')).toBe(false);
  expect(authMatches('s3cret', 's3cret')).toBe(false);
  expect(authMatches(null, 's3cret')).toBe(false);
  expect(authMatches('Bearer ', '')).toBe(false);
});

describe('transferIds', () => {
  it('returns lower-cased valid UUIDs from transferred_from / transferred_to, skipping anonymous ids', () => {
    expect(
      transferIds({
        type: 'TRANSFER',
        app_user_id: '',
        transferred_from: ['3F1C2B4A-9D8E-4F7A-8B6C-1A2B3C4D5E6F', '$RCAnonymousID:abc'],
        transferred_to: ['11111111-1111-1111-1111-111111111111', 7 as unknown as string],
      }),
    ).toEqual({ from: ['3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f'], to: ['11111111-1111-1111-1111-111111111111'] });
  });
  it('is null for other events and copes with missing arrays', () => {
    expect(transferIds({ type: 'RENEWAL', app_user_id: 'x' })).toBeNull();
    expect(transferIds({ type: 'TRANSFER', app_user_id: '' })).toEqual({ from: [], to: [] });
  });
});
