/**
 * Read a RevenueCat customer's current Plus entitlement (REST v1 GET /subscribers/{id}). Pure TS,
 * no imports: used by the revenuecat-webhook Edge Function for TRANSFER events, tested by Jest
 * with an injected fetch. Never throws.
 *
 * Response: { request_date, subscriber: { entitlements: { <id>: { expires_date, product_identifier,
 * purchase_date, grace_period_expires_date } }, ... } }. Entitlements include expired ones; a null
 * expires_date means no end date. GET creates the customer if missing (201) with no entitlements.
 * https://www.revenuecat.com/docs/api-v1/customers
 */

import { PLUS_ENTITLEMENT, type EntitlementRow } from './revenuecat.ts';

/** The slice of fetch this needs (the global fetch fits) */
export type GetFetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; signal?: AbortSignal },
) => Promise<{ ok: boolean; status: number; json: () => Promise<unknown> }>;

export type RcSubscriberOutcome = { status: 'ok'; row: EntitlementRow } | { status: 'skipped' } | { status: 'failed' };

/** 'skipped' without a key; 'failed' on any HTTP, network or shape error; else the row to write */
export async function fetchPlusEntitlement(
  userId: string,
  secretKey: string | undefined,
  fetchFn: GetFetchLike,
  now: Date,
  timeoutMs = 10_000,
): Promise<RcSubscriberOutcome> {
  if (!secretKey) return { status: 'skipped' };
  try {
    const res = await fetchFn(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      method: 'GET',
      headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' },
      signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(timeoutMs) : undefined,
    });
    if (!res.ok) return { status: 'failed' };
    const body = (await res.json()) as { subscriber?: { entitlements?: Record<string, unknown> } } | null;
    const ents = body?.subscriber?.entitlements;
    if (!ents || typeof ents !== 'object') return { status: 'failed' };
    const e = ents[PLUS_ENTITLEMENT] as { expires_date?: unknown; product_identifier?: unknown } | undefined;
    if (!e || typeof e !== 'object') return { status: 'ok', row: { user_id: userId, plus: false, product_id: null, expires_at: null } };
    const product = typeof e.product_identifier === 'string' && e.product_identifier ? e.product_identifier : null;
    if (e.expires_date === null || e.expires_date === undefined) {
      return { status: 'ok', row: { user_id: userId, plus: true, product_id: product, expires_at: null } };
    }
    const end = typeof e.expires_date === 'string' ? Date.parse(e.expires_date) : NaN;
    if (!Number.isFinite(end)) return { status: 'failed' };
    return {
      status: 'ok',
      row: { user_id: userId, plus: end > now.getTime(), product_id: product, expires_at: new Date(end).toISOString() },
    };
  } catch {
    return { status: 'failed' };
  }
}
