/**
 * Time budget for AI calls inside an Edge Function. Pure TS, no imports.
 */

/** Milliseconds left of `totalMs`, counted from `startMs`; never below 0 */
export function remainingBudget(startMs: number, nowMs: number, totalMs: number): number {
  return Math.max(0, totalMs - (nowMs - startMs));
}

/**
 * Outcome of one AI attempt:
 * - 'invalid': a plan came back but failed validation (worth one retry with the errors)
 * - 'stopped': refusal, max_tokens or another non-final stop (a retry won't help)
 * - 'error': API / network error or the deadline aborted the call
 */
export type AttemptOutcome = 'invalid' | 'stopped' | 'error';

/** Retry only after a validation failure, and only if at least `minMs` of budget is left */
export function shouldRetry(a: { outcome: AttemptOutcome; remainingMs: number; minMs: number }): boolean {
  return a.outcome === 'invalid' && a.remainingMs >= a.minMs;
}
