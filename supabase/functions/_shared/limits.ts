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

/** Plus: plan generations per Bangkok day (the server re-checks this inside save_plan) */
export const PLUS_PLAN_DAILY = 3;

export type PlanAllowance = { allowed: true } | { allowed: false; reason: 'plus_required' | 'plan_daily' };

/**
 * Free users get one plan ever (at first setup); Plus users get PLUS_PLAN_DAILY per Bangkok day.
 * Counts come from public.plan_generations (rows only the service role can write), never from settings.
 */
export function canGeneratePlan(a: { plus: boolean; lifetimeCount: number; todayCount: number }): PlanAllowance {
  if (!a.plus) return a.lifetimeCount === 0 ? { allowed: true } : { allowed: false, reason: 'plus_required' };
  return a.todayCount < PLUS_PLAN_DAILY ? { allowed: true } : { allowed: false, reason: 'plan_daily' };
}

/* ---------- coach limits ---------- */

/** Free: coach reviews per calendar month (Asia/Bangkok) */
export const FREE_MONTHLY = 4;
/** Plus: silent fair-use cap per Bangkok day */
export const PLUS_DAILY = 10;
/** Asia/Bangkok is UTC+7 all year (no daylight saving) */
export const BKK_OFFSET_MIN = 420;

const OFFSET_MS = BKK_OFFSET_MIN * 60_000;
const DAY_MS = 86_400_000;

/** Bangkok wall-clock date parts of an instant */
function bkkParts(now: Date): { y: number; m: number; d: number } {
  const local = new Date(now.getTime() + OFFSET_MS);
  return { y: local.getUTCFullYear(), m: local.getUTCMonth(), d: local.getUTCDate() };
}

/** 00:00 on the 1st of the current Bangkok month, as a UTC instant */
export function bangkokMonthStart(now: Date): Date {
  const { y, m } = bkkParts(now);
  return new Date(Date.UTC(y, m, 1) - OFFSET_MS);
}

/** 00:00 of the current Bangkok day, as a UTC instant */
export function bangkokDayStart(now: Date): Date {
  const { y, m, d } = bkkParts(now);
  return new Date(Date.UTC(y, m, d) - OFFSET_MS);
}

/** 00:00 of the next Bangkok day, as a UTC instant */
export function nextBangkokDayStart(now: Date): Date {
  return new Date(bangkokDayStart(now).getTime() + DAY_MS);
}

/** 00:00 on the 1st of the next Bangkok month, as a UTC instant */
function nextBangkokMonthStart(now: Date): Date {
  const { y, m } = bkkParts(now);
  return new Date(Date.UTC(y, m + 1, 1) - OFFSET_MS);
}

/** `left` is null for Plus (the daily cap is silent fair use, not shown) */
export type Allowance =
  | { allowed: true; left: number | null }
  | { allowed: false; reason: 'free_monthly' | 'plus_daily'; nextAt: string };

/**
 * May the user get another coach review now? `createdAt` = timestamps of their saved (successful)
 * reviews; only those inside the current Bangkok month (Free) or day (Plus) count.
 */
export function coachAllowance(a: { plus: boolean; createdAt: string[]; now: Date }): Allowance {
  const since = (a.plus ? bangkokDayStart(a.now) : bangkokMonthStart(a.now)).getTime();
  let used = 0;
  for (const s of a.createdAt) {
    const t = Date.parse(s);
    if (Number.isFinite(t) && t >= since) used++;
  }
  if (a.plus) {
    if (used >= PLUS_DAILY) {
      return { allowed: false, reason: 'plus_daily', nextAt: new Date(since + DAY_MS).toISOString() };
    }
    return { allowed: true, left: null };
  }
  if (used >= FREE_MONTHLY) {
    return { allowed: false, reason: 'free_monthly', nextAt: nextBangkokMonthStart(a.now).toISOString() };
  }
  return { allowed: true, left: FREE_MONTHLY - used };
}
