// First Million: delete the signed-in user's account
//
// POST with the user's JWT (no body; a user id in the body is never read).
//   1. Deletes the user's RevenueCat customer (so a later account can't inherit their Plus history).
//      Skipped with a log line when REVENUECAT_SECRET_KEY is unset. A 404 (never bought) is fine.
//      Any other RevenueCat failure is logged and deletion still goes ahead: the user's right to
//      delete their account outranks the RevenueCat clean-up (redo it from the RevenueCat dashboard).
//   2. Deletes the auth user. Every user table references auth.users with ON DELETE CASCADE
//      (settings, tasks, checks, habit_logs, money_entries, coach_reviews, periods, period_goals,
//      entitlements), so all the user's rows go with it.
//
// Responses: 200 { deleted: true } · 401 { error: 'unauthorized' } · 405 · 500 { error: 'failed' }
// Never logs tokens or emails.
//
// Secrets (set with `supabase secrets set`):
//   REVENUECAT_SECRET_KEY   optional: a RevenueCat secret API key (sk_...)
// SUPABASE_URL and the secret key (SUPABASE_SECRET_KEYS, or the legacy SUPABASE_SERVICE_ROLE_KEY)
// are provided by Supabase automatically.

import { createClient } from '@supabase/supabase-js';

const cors = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

function json(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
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

/** Best effort: never throws, never blocks the account deletion */
async function deleteRevenueCatCustomer(userId: string): Promise<void> {
  const key = Deno.env.get('REVENUECAT_SECRET_KEY');
  if (!key) {
    console.log('delete-account: REVENUECAT_SECRET_KEY not set, skipping RevenueCat delete');
    return;
  }
  try {
    const res = await fetch(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${key}`, 'Content-Type': 'application/json' },
      signal: AbortSignal.timeout(10_000),
    });
    await res.body?.cancel();
    if (!res.ok && res.status !== 404) {
      console.error('delete-account: RevenueCat delete failed, status', res.status, 'user', userId);
    }
  } catch (e) {
    console.error('delete-account: RevenueCat delete error', (e as Error).name, 'user', userId);
  }
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  if (req.method !== 'POST') return json({ error: 'method_not_allowed' }, 405);

  const url = Deno.env.get('SUPABASE_URL');
  const serviceKey = secretKey();
  if (!url || !serviceKey) {
    console.error('delete-account: Supabase keys are missing');
    return json({ error: 'failed' }, 500);
  }

  // who is asking: only the verified JWT decides which account is deleted
  const jwt = (req.headers.get('Authorization') ?? '').replace(/^Bearer\s+/i, '');
  if (!jwt) return json({ error: 'unauthorized' }, 401);
  const db = createClient(url, serviceKey, { auth: { persistSession: false, autoRefreshToken: false } });
  const { data: auth, error: authError } = await db.auth.getUser(jwt);
  if (authError || !auth?.user) return json({ error: 'unauthorized' }, 401);
  const userId = auth.user.id;

  await deleteRevenueCatCustomer(userId);

  const { error } = await db.auth.admin.deleteUser(userId);
  if (error) {
    console.error('delete-account: deleteUser failed', error.message, 'user', userId);
    return json({ error: 'failed' }, 500);
  }
  console.log('delete-account: deleted user', userId);
  return json({ deleted: true });
});
