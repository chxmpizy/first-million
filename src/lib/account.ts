/**
 * Account actions used by Settings: sign out, delete the account, manage the subscription.
 * Both sign-out paths also log RevenueCat out and clear per-user phone data (lib/local-data), so the
 * next user on this phone starts clean. The root layout does the same when a session ends on its own.
 */
import { isAuthApiError } from '@supabase/supabase-js';

import { clearLocalUserData } from '@/lib/local-data';
import { logOutPurchases } from '@/lib/purchases';
import { supabase } from '@/lib/supabase';

/** The store's own subscription page (Plus is managed and cancelled there), or null on web */
export function subscriptionUrl(os: string): string | null {
  if (os === 'ios') return 'https://apps.apple.com/account/subscriptions';
  if (os === 'android') return 'https://play.google.com/store/account/subscriptions';
  return null;
}

/** Sign out of RevenueCat and Supabase (the root layout clears cached queries and shows login) */
export async function signOut(): Promise<void> {
  await logOutPurchases();
  await clearLocalUserData();
  await supabase.auth.signOut();
}

export class DeleteAccountError extends Error {}

function statusOf(error: unknown): number | null {
  const ctx = (error as { context?: unknown } | null)?.context;
  return ctx instanceof Response ? ctx.status : null;
}

/**
 * Delete the signed-in user's account and all their data (delete-account Edge Function), then sign
 * out locally. Throws DeleteAccountError if the server did not delete the account.
 */
export async function deleteAccount(): Promise<void> {
  const invoke = () => supabase.functions.invoke('delete-account', { method: 'POST' });
  let { error } = await invoke();
  // 401: maybe just an expired access token. Refresh and retry once. Only when the auth server itself
  // rejects the refresh token (400/401) is the account (or this session) gone, and then we just finish
  // signing out here. A refresh that fails on the network or with a server error proves nothing.
  if (error && statusOf(error) === 401) {
    const refreshed = await supabase.auth.refreshSession();
    if (refreshed.error) {
      const gone = isAuthApiError(refreshed.error) && (refreshed.error.status === 400 || refreshed.error.status === 401);
      if (!gone) throw new DeleteAccountError(refreshed.error.message);
      error = null;
    } else if (!refreshed.data?.session) {
      throw new DeleteAccountError('no session');
    } else ({ error } = await invoke());
  }
  if (error) {
    let message = error.message;
    const ctx = (error as { context?: unknown }).context;
    if (ctx instanceof Response) {
      const body = (await ctx.json().catch(() => ({}))) as { message?: string; error?: string };
      message = body.message ?? body.error ?? message;
    }
    throw new DeleteAccountError(message);
  }
  await logOutPurchases();
  await clearLocalUserData();
  // the auth user is gone; the server can't revoke this session, so only clear it on this device
  await supabase.auth.signOut({ scope: 'local' });
}
