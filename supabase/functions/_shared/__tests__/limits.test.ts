import {
  BKK_OFFSET_MIN,
  FREE_MONTHLY,
  PLUS_DAILY,
  PLUS_PLAN_DAILY,
  bangkokDayStart,
  bangkokMonthStart,
  canGeneratePlan,
  coachAllowance,
  isPlus,
  nextBangkokDayStart,
} from '../limits';

const NOW = new Date('2026-12-15T12:00:00Z');

test('PLUS_PLAN_DAILY is 3', () => {
  expect(PLUS_PLAN_DAILY).toBe(3);
});

test('canGeneratePlan: Free with no plan generated yet may generate', () => {
  expect(canGeneratePlan({ plus: false, lifetimeCount: 0, todayCount: 0 })).toEqual({ allowed: true });
});

test('canGeneratePlan: Free with one plan already may not generate again', () => {
  expect(canGeneratePlan({ plus: false, lifetimeCount: 1, todayCount: 0 })).toEqual({
    allowed: false,
    reason: 'plus_required',
  });
});

test('canGeneratePlan: Plus with 2 today may, with 3 today may not', () => {
  expect(canGeneratePlan({ plus: true, lifetimeCount: 5, todayCount: 2 })).toEqual({ allowed: true });
  expect(canGeneratePlan({ plus: true, lifetimeCount: 5, todayCount: 3 })).toEqual({
    allowed: false,
    reason: 'plan_daily',
  });
});

test('canGeneratePlan: Plus with many older plans but none today may', () => {
  expect(canGeneratePlan({ plus: true, lifetimeCount: 40, todayCount: 0 })).toEqual({ allowed: true });
});

test('nextBangkokDayStart is the next 00:00 Bangkok', () => {
  expect(nextBangkokDayStart(new Date('2026-12-15T12:00:00Z')).toISOString()).toBe('2026-12-15T17:00:00.000Z');
  expect(nextBangkokDayStart(new Date('2026-12-15T17:00:00Z')).toISOString()).toBe('2026-12-16T17:00:00.000Z');
});

test('isPlus false after expiry', () => {
  expect(isPlus({ plus: true, expires_at: '2026-12-14T00:00:00Z' }, NOW)).toBe(false);
});

test('isPlus true when plus with no expiry', () => {
  expect(isPlus({ plus: true, expires_at: null }, NOW)).toBe(true);
});

test('isPlus true before expiry, false without a row or when plus is off', () => {
  expect(isPlus({ plus: true, expires_at: '2027-01-15T00:00:00Z' }, NOW)).toBe(true);
  expect(isPlus(null, NOW)).toBe(false);
  expect(isPlus({ plus: false, expires_at: null }, NOW)).toBe(false);
});

/* ---------- coach limits (Bangkok calendar) ---------- */

test('constants', () => {
  expect(FREE_MONTHLY).toBe(4);
  expect(PLUS_DAILY).toBe(10);
  expect(BKK_OFFSET_MIN).toBe(420);
});

test('bangkokMonthStart uses UTC+7', () => {
  // 02:30 on 1 Jan in Bangkok is still 31 Dec in UTC
  expect(bangkokMonthStart(new Date('2026-12-31T19:30:00Z')).toISOString()).toBe('2026-12-31T17:00:00.000Z');
  expect(bangkokMonthStart(new Date('2026-12-15T12:00:00Z')).toISOString()).toBe('2026-11-30T17:00:00.000Z');
});

test('bangkokDayStart uses UTC+7', () => {
  expect(bangkokDayStart(new Date('2026-12-31T19:30:00Z')).toISOString()).toBe('2026-12-31T17:00:00.000Z');
  expect(bangkokDayStart(new Date('2026-12-15T16:59:00Z')).toISOString()).toBe('2026-12-14T17:00:00.000Z');
});

test('Free with 4 reviews this Bangkok month is not allowed until next month', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  const createdAt = ['2026-11-30T17:00:00Z', '2026-12-03T10:00:00Z', '2026-12-08T10:00:00Z', '2026-12-14T10:00:00Z'];
  expect(coachAllowance({ plus: false, createdAt, now })).toEqual({
    allowed: false,
    reason: 'free_monthly',
    nextAt: '2026-12-31T17:00:00.000Z',
  });
});

test('Free with 4 reviews all last month is allowed with 4 left', () => {
  const now = new Date('2026-12-31T19:30:00Z'); // 1 Jan 02:30 Bangkok
  const createdAt = ['2026-12-03T10:00:00Z', '2026-12-08T10:00:00Z', '2026-12-14T10:00:00Z', '2026-12-31T16:59:00Z'];
  expect(coachAllowance({ plus: false, createdAt, now })).toEqual({ allowed: true, left: 4 });
});

test('Free with 1 review this month has 3 left', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  expect(coachAllowance({ plus: false, createdAt: ['2026-12-10T00:00:00Z'], now })).toEqual({ allowed: true, left: 3 });
});

test('Plus with 10 today is not allowed (plus_daily), with 9 it is', () => {
  const now = new Date('2026-12-15T12:00:00Z'); // 19:00 Bangkok
  const today = Array.from({ length: 10 }, (_, i) => `2026-12-15T0${i}:00:00Z`);
  expect(coachAllowance({ plus: true, createdAt: today, now })).toEqual({
    allowed: false,
    reason: 'plus_daily',
    nextAt: '2026-12-15T17:00:00.000Z',
  });
  expect(coachAllowance({ plus: true, createdAt: today.slice(1), now })).toEqual({ allowed: true, left: null });
});

test('Plus ignores the monthly cap and yesterday', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  const createdAt = Array.from({ length: 20 }, (_, i) => `2026-12-14T${String(i).padStart(2, '0')}:00:00Z`);
  // 2026-12-14T17:00Z onwards is 15 Dec Bangkok: 17,18,19 = 3 today
  expect(coachAllowance({ plus: true, createdAt, now })).toEqual({ allowed: true, left: null });
});

test('bad timestamps are ignored', () => {
  const now = new Date('2026-12-15T12:00:00Z');
  expect(coachAllowance({ plus: false, createdAt: ['nope', ''], now })).toEqual({ allowed: true, left: 4 });
});
