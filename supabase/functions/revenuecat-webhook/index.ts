// First Million: RevenueCat webhook
//
// RevenueCat POSTs { api_version, event: {...} } here on every subscription change. We map the event
// to the user's public.entitlements row (entitlementFromEvent + mergeEntitlement in _shared/revenuecat.ts)
// and upsert it with the service role. The server's coach and plan limits read that row, so this
// function is what grants Plus on the server.
//
// Auth: RevenueCat sends the Authorization header value set in its dashboard verbatim. Set it to
// `Bearer <REVENUECAT_WEBHOOK_SECRET>`. Deploy with --no-verify-jwt (RevenueCat has no Supabase JWT).
//
// Responses: 200 { ok: true } written · 200 { ignored: <why> } nothing to do (RevenueCat must not retry)
//            400 { error: 'bad_request' } · 401 { error: 'unauthorized' } · 405 · 500 { error: 'failed' }
//            (500 makes RevenueCat retry, up to 5 times over about 80 minutes)
//
// Secrets (set with `supabase secrets set`):
//   REVENUECAT_WEBHOOK_SECRET   required: the shared secret in the Authorization header
// SUPABASE_URL and the secret key (SUPABASE_SECRET_KEYS, or the legacy SUPABASE_SERVICE_ROLE_KEY)
// are provided by Supabase automatically.

import { createClient } from '@supabase/supabase-js';

import { authMatches, entitlementFromEvent, mergeEntitlement, type EntitlementRow, type RcEvent } from '../_shared/revenuecat.ts';

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } });
}

/** New projects get SUPABASE_SECRET_KEYS (JSON); older ones get SUPABASE_SERVICE_ROLE_KEY */
function secretKey(): string | undefined {
  try {
    const keys = JSON.parse(Deno.env.get('SUPABASE_SECRET_KEYS') ?? '{}') as Record<string, string>;
    if (keys.default) return keys.default;
  } catch {
    /* fall through */
  }
  return Deno.env.get('SUPABASE_SECRET_KEY') ?? Deno.env.get('SUPABASE_SERVICE_ROLE_KEY');
}

Deno.serve(async (req) => {
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const secret = Deno.env.get('REVENUECAT_WEBHOOK_SECRET');
  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = secretKey();
  if (!secret || !url || !serviceKey) {
    console.error('revenuecat-webhook: missing REVENUECAT_WEBHOOK_SECRET or Supabase keys');
    return json({ error: 'failed' }, 500);
  }
  if (!authMatches(req.headers.get('Authorization'), secret)) return json({ error: 'unauthorized' }, 401);

  let ev: RcEvent | undefined;
  try {
    const body = (await req.json()) as { event?: RcEvent };
    ev = body?.event;
  } catch {
    return json({ error: 'bad_request' }, 400);
  }
  if (!ev || typeof ev !== 'object') return json({ error: 'bad_request' }, 400);

  const next = entitlementFromEvent(ev);
  if (!next) return json({ ignored: 'event' });

  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });

  const { data: stored, error: readError } = await db
    .from('entitlements')
    .select('user_id, plus, product_id, expires_at')
    .eq('user_id', next.user_id)
    .maybeSingle();
  if (readError) {
    console.error('revenuecat-webhook: read failed', readError.message);
    return json({ error: 'failed' }, 500);
  }

  const row = mergeEntitlement((stored as EntitlementRow | null) ?? null, next, ev.type);
  if (!row) return json({ ignored: 'stale' });

  const { error } = await db
    .from('entitlements')
    .upsert({ ...row, updated_at: new Date().toISOString() }, { onConflict: 'user_id' });
  if (error) {
    // 23503: no such auth user (account deleted); retrying would never succeed
    if (error.code === '23503') return json({ ignored: 'unknown_user' });
    console.error('revenuecat-webhook: upsert failed', error.message);
    return json({ error: 'failed' }, 500);
  }
  return json({ ok: true });
});
