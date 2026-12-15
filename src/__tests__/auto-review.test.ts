import { describe, expect, it } from '@jest/globals';

import { autoReviewSession, resetAutoReviewSession, shouldAutoReview } from '@/lib/auto-review';

// 2026-12-13 is a Sunday
const at = (d: number, h: number, m = 0) => new Date(2026, 11, d, h, m);

describe('shouldAutoReview', () => {
  it('is false on the review day before 19:00', () => {
    expect(shouldAutoReview({ now: at(13, 18, 59), reviewDay: 0, lastReviewAt: null, allowed: true, since: null })).toBe(false);
  });
  it('is true on the review day at 19:00 with no reviews', () => {
    expect(shouldAutoReview({ now: at(13, 19, 0), reviewDay: 0, lastReviewAt: null, allowed: true, since: null })).toBe(true);
  });
  it('is true on Tuesday after a missed Sunday', () => {
    const last = at(6, 20).toISOString(); // the Sunday before
    expect(shouldAutoReview({ now: at(15, 9), reviewDay: 0, lastReviewAt: last, allowed: true, since: null })).toBe(true);
  });
  it('is false on Tuesday when a review exists from Sunday 20:00', () => {
    expect(shouldAutoReview({ now: at(15, 9), reviewDay: 0, lastReviewAt: at(13, 20).toISOString(), allowed: true, since: null })).toBe(false);
  });
  it('is false when not allowed', () => {
    expect(shouldAutoReview({ now: at(13, 19, 0), reviewDay: 0, lastReviewAt: null, allowed: false, since: null })).toBe(false);
  });
  it('is false for an unparseable lastReviewAt only when it cannot be a review; treats it as none', () => {
    expect(shouldAutoReview({ now: at(13, 19, 0), reviewDay: 0, lastReviewAt: 'nope', allowed: true, since: null })).toBe(true);
  });
  it('works for other review days (Wednesday = 3)', () => {
    expect(shouldAutoReview({ now: at(16, 19, 30), reviewDay: 3, lastReviewAt: null, allowed: true, since: null })).toBe(true);
    expect(shouldAutoReview({ now: at(16, 12), reviewDay: 3, lastReviewAt: null, allowed: true, since: null })).toBe(false);
    expect(shouldAutoReview({ now: at(17, 8), reviewDay: 3, lastReviewAt: at(16, 19, 5).toISOString(), allowed: true, since: null })).toBe(false);
  });
});

describe('shouldAutoReview since', () => {
  it('is false for a brand-new user whose plan is newer than the due time', () => {
    // set up on Tuesday; the last due time was Sunday 19:00
    expect(shouldAutoReview({ now: at(15, 9), reviewDay: 0, lastReviewAt: null, allowed: true, since: at(15, 8).toISOString() })).toBe(false);
  });
  it('is true once a due time passes after the user started', () => {
    expect(shouldAutoReview({ now: at(20, 19, 1), reviewDay: 0, lastReviewAt: null, allowed: true, since: at(15, 8).toISOString() })).toBe(true);
  });
  it('is true when since is exactly the due time or earlier', () => {
    expect(shouldAutoReview({ now: at(15, 9), reviewDay: 0, lastReviewAt: null, allowed: true, since: at(13, 19).toISOString() })).toBe(true);
  });
  it('ignores an unparseable since', () => {
    expect(shouldAutoReview({ now: at(15, 9), reviewDay: 0, lastReviewAt: null, allowed: true, since: 'nope' })).toBe(true);
  });
});

describe('autoReviewSession', () => {
  it('resets attempted and the banner', () => {
    autoReviewSession.attempted = true;
    autoReviewSession.readyBanner = true;
    resetAutoReviewSession();
    expect(autoReviewSession).toEqual({ attempted: false, readyBanner: false });
  });
});
