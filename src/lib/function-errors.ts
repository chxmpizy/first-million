/**
 * Errors from our Edge Functions, parsed from the JSON body they answer with (pure, no Supabase
 * import, so it can be unit-tested). supabase-js gives a FunctionsHttpError whose `context` is the
 * Response; a network failure has no Response, and then the body is {}.
 */

type Body = Record<string, unknown>;

const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : undefined);

/** The error's JSON body, or {} when there is none (network error, HTML from a proxy, not an object) */
export async function errorBody(error: unknown): Promise<Body> {
  const ctx = (error as { context?: unknown } | null)?.context;
  if (!(ctx instanceof Response)) return {};
  const body: unknown = await ctx.json().catch(() => null);
  return body && typeof body === 'object' && !Array.isArray(body) ? (body as Body) : {};
}

/* ---------- weekly-coach ---------- */

export type CoachLimitReason = 'free_monthly' | 'plus_daily';

export class CoachError extends Error {
  constructor(
    public code: string,
    message: string,
    public nextAt?: string,
    public reason?: CoachLimitReason,
  ) {
    super(message);
  }
}

/** weekly-coach answers errors as { error, message?, reason?, next_at? }; no code means 'network' */
export function coachErrorFrom(body: Body, fallbackMessage: string): CoachError {
  const reason = body.reason === 'free_monthly' || body.reason === 'plus_daily' ? body.reason : undefined;
  return new CoachError(str(body.error) ?? 'network', str(body.message) ?? fallbackMessage, str(body.next_at), reason);
}

/* ---------- generate-plan ---------- */

/** limit_reached = Plus used today's plan generations (reason 'plan_daily'); nextAt = when they come back */
export type PlanErrorCode = 'plus_required' | 'limit_reached' | 'profile_incomplete' | 'failed';

export class PlanError extends Error {
  constructor(
    public code: PlanErrorCode,
    message: string,
    public nextAt?: string,
  ) {
    super(message);
  }
}

const PLAN_CODES: PlanErrorCode[] = ['plus_required', 'limit_reached', 'profile_incomplete', 'failed'];

/** generate-plan answers errors as { error, reason?, next_at? }; anything unknown is 'failed' */
export function planErrorFrom(body: Body, message: string): PlanError {
  const code = PLAN_CODES.find((c) => c === body.error) ?? 'failed';
  return new PlanError(code, message, str(body.next_at));
}
