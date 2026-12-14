/**
 * Free / Plus limits. Pure TS, no imports: shared by the app (via @shared/*) and the Edge Functions.
 */

export type Entitlement = { plus: boolean; expires_at: string | null };

/** Plus is active when the flag is on and it has not expired (null expiry = no end date) */
export function isPlus(e: Entitlement | null, now: Date): boolean {
  if (!e || !e.plus) return false;
  if (e.expires_at === null) return true;
  const end = Date.parse(e.expires_at);
  return Number.isFinite(end) && end > now.getTime();
}

/** Free users get one plan (at first setup); Plus users can re-tune any time */
export function canGeneratePlan(a: { plus: boolean; planGeneratedAt: string | null }): boolean {
  return a.plus || a.planGeneratedAt === null;
}
