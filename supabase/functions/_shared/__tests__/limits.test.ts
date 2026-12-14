import { canGeneratePlan, isPlus } from '../limits';

const NOW = new Date('2026-12-15T12:00:00Z');

test('canGeneratePlan: free user without a plan may generate', () => {
  expect(canGeneratePlan({ plus: false, planGeneratedAt: null })).toBe(true);
});

test('canGeneratePlan: free user with a plan may not generate again', () => {
  expect(canGeneratePlan({ plus: false, planGeneratedAt: '2026-12-01T00:00:00Z' })).toBe(false);
});

test('canGeneratePlan: plus user may re-tune', () => {
  expect(canGeneratePlan({ plus: true, planGeneratedAt: '2026-12-01T00:00:00Z' })).toBe(true);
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
