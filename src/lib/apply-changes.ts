/** `index` = the change that failed (0-based); the ones before it were applied */
export class ApplyError extends Error {
  constructor(
    public index: number,
    message: string,
  ) {
    super(message);
  }
}

/**
 * Apply items one after another. Stops at the first failure and throws ApplyError with its index;
 * returns how many were applied otherwise. (The core of useApplyChanges, pure so it can be tested.)
 */
export async function applyInOrder<T>(items: T[], apply: (item: T, index: number) => Promise<void>): Promise<number> {
  for (let i = 0; i < items.length; i++) {
    try {
      await apply(items[i], i);
    } catch (e) {
      throw new ApplyError(i, (e as Error).message);
    }
  }
  return items.length;
}
