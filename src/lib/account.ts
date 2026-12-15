/**
 * Account actions used by Settings: sign out, delete the account, manage the subscription.
 * Both sign-out paths also log RevenueCat out, so the next user on this phone starts clean.
 */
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
  await supabase.auth.signOut();
}

export class DeleteAccountError extends Error {}

/**
 * Delete the signed-in user's account and all their data (delete-account Edge Function), then sign
 * out locally. Throws DeleteAccountError if the server did not delete the account.
 */
export async function deleteAccount(): Promise<void> {
  const { error } = await supabase.functions.invoke('delete-account', { method: 'POST' });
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
  // the auth user is gone; the server can't revoke this session, so only clear it on this device
  await supabase.auth.signOut({ scope: 'local' });
}
