import { remainingBudget, shouldRetry } from '../budget';

test('remainingBudget counts down from the request start and never goes below 0', () => {
  expect(remainingBudget(1_000, 1_000, 110_000)).toBe(110_000);
  expect(remainingBudget(1_000, 61_000, 110_000)).toBe(50_000);
  expect(remainingBudget(1_000, 200_000, 110_000)).toBe(0);
});

test('shouldRetry only after a validation failure with enough budget left', () => {
  expect(shouldRetry({ outcome: 'invalid', remainingMs: 45_000, minMs: 45_000 })).toBe(true);
  expect(shouldRetry({ outcome: 'invalid', remainingMs: 44_999, minMs: 45_000 })).toBe(false);
});

test('shouldRetry never after a stop (refusal, max_tokens), an error or an abort', () => {
  for (const outcome of ['stopped', 'error'] as const) {
    expect(shouldRetry({ outcome, remainingMs: 100_000, minMs: 45_000 })).toBe(false);
  }
});
