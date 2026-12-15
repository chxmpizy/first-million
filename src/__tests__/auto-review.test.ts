import { describe, expect, it } from '@jest/globals';

import { shouldAutoReview } from '@/lib/auto-review';

// 2026-12-13 is a Sunday
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

describe('shouldAutoReview', () => {
  it('is false on the review day before 19:00', () => {
    expect(shouldAutoReview({ now: at(13, 18, 59), reviewDay: 0, lastReviewAt: null, allowed: true })).toBe(false);
  });
  it('is true on the review day at 19:00 with no reviews', () => {
    expect(shouldAutoReview({ now: at(13, 19, 0), reviewDay: 0, lastReviewAt: null, allowed: true })).toBe(true);
  });
  it('is true on Tuesday after a missed Sunday', () => {
    const last = at(6, 20).toISOString(); // the Sunday before
    expect(shouldAutoReview({ now: at(15, 9), reviewDay: 0, lastReviewAt: last, allowed: true })).toBe(true);
  });
  it('is false on Tuesday when a review exists from Sunday 20:00', () => {
    expect(shouldAutoReview({ now: at(15, 9), reviewDay: 0, lastReviewAt: at(13, 20).toISOString(), allowed: true })).toBe(false);
  });
  it('is false when not allowed', () => {
    expect(shouldAutoReview({ now: at(13, 19, 0), reviewDay: 0, lastReviewAt: null, allowed: false })).toBe(false);
  });
  it('is false for an unparseable lastReviewAt only when it cannot be a review; treats it as none', () => {
    expect(shouldAutoReview({ now: at(13, 19, 0), reviewDay: 0, lastReviewAt: 'nope', allowed: true })).toBe(true);
  });
  it('works for other review days (Wednesday = 3)', () => {
    expect(shouldAutoReview({ now: at(16, 19, 30), reviewDay: 3, lastReviewAt: null, allowed: true })).toBe(true);
    expect(shouldAutoReview({ now: at(16, 12), reviewDay: 3, lastReviewAt: null, allowed: true })).toBe(false);
    expect(shouldAutoReview({ now: at(17, 8), reviewDay: 3, lastReviewAt: at(16, 19, 5).toISOString(), allowed: true })).toBe(false);
  });
});
