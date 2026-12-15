/**
 * Delete a RevenueCat customer (REST v1). Pure TS, no imports: used by the delete-account Edge
 * Function, tested by Jest with an injected fetch. Never throws.
 */

export type RcDeleteOutcome = 'deleted' | 'not_found' | 'skipped' | 'failed';

/** The slice of fetch this needs (the global fetch fits) */
export type FetchLike = (
  url: string,
  init: { method: string; headers: Record<string, string>; signal?: AbortSignal },
) => Promise<{ ok: boolean; status: number; body?: { cancel?: () => Promise<void> } | null }>;

/**
 * DELETE https://api.revenuecat.com/v1/subscribers/{user id} with the secret key.
 * 'skipped' without a key; 'not_found' on 404 (never bought); 'failed' on any other error.
 */
export async function deleteRcCustomer(
  userId: string,
  secretKey: string | undefined,
  fetchFn: FetchLike,
  timeoutMs = 10_000,
): Promise<RcDeleteOutcome> {
  if (!secretKey) return 'skipped';
  try {
    const res = await fetchFn(`https://api.revenuecat.com/v1/subscribers/${encodeURIComponent(userId)}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${secretKey}`, 'Content-Type': 'application/json' },
      signal: typeof AbortSignal !== 'undefined' && 'timeout' in AbortSignal ? AbortSignal.timeout(timeoutMs) : undefined,
    });
    await res.body?.cancel?.().catch(() => {});
    if (res.ok) return 'deleted';
    return res.status === 404 ? 'not_found' : 'failed';
  } catch {
    return 'failed';
  }
}
