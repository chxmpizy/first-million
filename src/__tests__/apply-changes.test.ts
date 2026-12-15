import { describe, expect, it, jest } from '@jest/globals';

import { ApplyError, applyInOrder } from '@/lib/apply-changes';

describe('applyInOrder', () => {
  it('applies every item in order and returns the count', async () => {
    const seen: string[] = [];
    const n = await applyInOrder(['a', 'b', 'c'], async (x) => {
      seen.push(x);
    });
    expect(n).toBe(3);
    expect(seen).toEqual(['a', 'b', 'c']);
  });

  it('stops at the first failure and reports its index', async () => {
    const apply = jest.fn(async (x: string) => {
      if (x === 'b') throw new Error('row not found');
    });
    const err = await applyInOrder(['a', 'b', 'c'], apply).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApplyError);
    expect(err).toMatchObject({ index: 1, message: 'row not found' });
    expect(apply).toHaveBeenCalledTimes(2);
  });

  it('an empty list applies nothing', async () => {
    const apply = jest.fn(async () => {});
    expect(await applyInOrder([], apply)).toBe(0);
    expect(apply).not.toHaveBeenCalled();
  });
});
