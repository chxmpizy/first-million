/** Hour (local time) the weekly review becomes due on the review day */
export const REVIEW_HOUR = 19;

/**
 * Pure rule for the automatic weekly review (device local time).
 * True when the most recent "review day at 19:00" has passed, no review exists since then,
 * it is not the review day itself before 19:00, and the coach allowance says a review is allowed.
 */
export function shouldAutoReview(a: { now: Date; reviewDay: number; lastReviewAt: string | null; allowed: boolean }): boolean {
  if (!a.allowed) return false;
  const { now } = a;
  const back = (now.getDay() - a.reviewDay + 7) % 7;
  const due = new Date(now.getFullYear(), now.getMonth(), now.getDate() - back, REVIEW_HOUR, 0, 0, 0);
  // on the review day before 19:00 the week is not over yet
  if (back === 0 && now < due) return false;
  const last = a.lastReviewAt ? Date.parse(a.lastReviewAt) : NaN;
  return !(Number.isFinite(last) && last >= due.getTime());
}
