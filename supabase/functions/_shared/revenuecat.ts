/**
 * RevenueCat webhook event -> entitlements row. Pure TS, no imports: shared by the app (via
 * @shared/*), the revenuecat-webhook Edge Function and Jest.
 *
 * Payload: { api_version, event: { type, app_user_id, product_id, expiration_at_ms, entitlement_ids, ... } }
 * https://www.revenuecat.com/docs/integrations/webhooks/event-types-and-fields
 */

/** The RevenueCat entitlement both products (plus_monthly, plus_yearly) unlock */
export const PLUS_ENTITLEMENT = 'plus';

export type RcEvent = {
  type: string;
  app_user_id: string;
  product_id?: string;
  expiration_at_ms?: number | null;
  entitlement_ids?: string[] | null;
  /** TRANSFER only: app user ids the purchases moved from / to */
  transferred_from?: string[] | null;
  transferred_to?: string[] | null;
};

/** One row of public.entitlements (minus updated_at) */
export type EntitlementRow = {
  user_id: string;
  plus: boolean;
  product_id: string | null;
  expires_at: string | null;
};

/** Events that mean "has Plus until expiration_at_ms". A cancelled or billing-issue subscription
 *  keeps Plus until it actually expires; a refund arrives as CANCELLATION with an early expiration. */
const ACTIVE = new Set(['INITIAL_PURCHASE', 'RENEWAL', 'PRODUCT_CHANGE', 'UNCANCELLATION', 'CANCELLATION', 'BILLING_ISSUE']);

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** App user ids are Supabase user ids; RevenueCat anonymous ids ($RCAnonymousID:...) are not */
export function isUuid(s: unknown): s is string {
  return typeof s === 'string' && UUID.test(s);
}

/**
 * The entitlements row an event implies, or null when the event doesn't change Plus
 * (TEST, TRANSFER (see transferIds), other types, no `plus` entitlement, or an app user id that isn't a Supabase user).
 */
export function entitlementFromEvent(ev: RcEvent): EntitlementRow | null {
  if (!ev || typeof ev.type !== 'string') return null;
  const active = ACTIVE.has(ev.type);
  if (!active && ev.type !== 'EXPIRATION') return null;
  if (!Array.isArray(ev.entitlement_ids) || !ev.entitlement_ids.includes(PLUS_ENTITLEMENT)) return null;
  if (!isUuid(ev.app_user_id)) return null;
  const ms = ev.expiration_at_ms;
  return {
    user_id: ev.app_user_id.toLowerCase(),
    plus: active,
    product_id: typeof ev.product_id === 'string' && ev.product_id ? ev.product_id : null,
    expires_at: typeof ms === 'number' && Number.isFinite(ms) ? new Date(ms).toISOString() : null,
  };
}

/**
 * For a TRANSFER event: the Supabase user ids (valid UUIDs, lower-cased) that lost and gained the
 * purchases. Null for any other event. The webhook turns Plus off for `from` and reads the current
 * state of each `to` user from the RevenueCat API (a TRANSFER carries no entitlement or expiry).
 */
export function transferIds(ev: RcEvent): { from: string[]; to: string[] } | null {
  if (!ev || ev.type !== 'TRANSFER') return null;
  const ids = (v: unknown) => (Array.isArray(v) ? v.filter(isUuid).map((s) => s.toLowerCase()) : []);
  return { from: ids(ev.transferred_from), to: ids(ev.transferred_to) };
}

/** expires_at as epoch ms; null (no end date) counts as forever */
function endMs(iso: string | null): number {
  if (iso === null) return Infinity;
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : -Infinity;
}

/**
 * What to write given the stored row and the row an event implies; null = keep the stored row.
 * Webhooks can arrive late or out of order, so a stale event must not undo newer state:
 * - EXPIRATION turns Plus off only if the stored row doesn't already run past the event's expiration
 *   (a renewal processed earlier wins). A stored row with no end date is turned off.
 * - Other events never shorten a stored Plus expiry, except CANCELLATION (a refund ends Plus early).
 */
export function mergeEntitlement(stored: EntitlementRow | null, next: EntitlementRow, type: string): EntitlementRow | null {
  if (!stored) return next;
  if (!next.plus) {
    const later = stored.expires_at !== null && next.expires_at !== null && endMs(stored.expires_at) > endMs(next.expires_at);
    if (stored.plus && later) return null;
    return next;
  }
  if (stored.plus && type !== 'CANCELLATION' && endMs(stored.expires_at) > endMs(next.expires_at)) {
    return { ...next, expires_at: stored.expires_at };
  }
  return next;
}

/**
 * Does the Authorization header equal `Bearer <secret>`? Compares every character whatever the
 * lengths, so the time taken doesn't reveal how much of the secret matched. Empty secret never matches.
 */
export function authMatches(header: string | null | undefined, secret: string): boolean {
  if (!secret) return false;
  const want = `Bearer ${secret}`;
  const got = header ?? '';
  let diff = want.length ^ got.length;
  for (let i = 0; i < want.length; i++) {
    diff |= want.charCodeAt(i) ^ (i < got.length ? got.charCodeAt(i) : 0);
  }
  return diff === 0;
}
