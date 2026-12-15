import { describe, expect, it, jest } from '@jest/globals';

import { fetchPlusEntitlement, type GetFetchLike } from '../rc-subscriber';

const ID = '3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f';
const NOW = new Date('2026-12-15T12:00:00Z');

function fakeFetch(status: number, body: unknown) {
  return jest.fn<GetFetchLike>(async () => ({ ok: status >= 200 && status < 300, status, json: async () => body }));
}
const sub = (entitlements: Record<string, unknown>) => ({ request_date: 'x', subscriber: { entitlements } });

describe('fetchPlusEntitlement', () => {
  it('GETs the subscriber with the secret key and maps an active plus entitlement', async () => {
    const f = fakeFetch(200, sub({ plus: { expires_date: '2027-01-15T00:00:00Z', product_identifier: 'plus_monthly', purchase_date: '2026-12-15T00:00:00Z' } }));
    await expect(fetchPlusEntitlement(ID, 'sk_test', f, NOW)).resolves.toEqual({
      status: 'ok',
      row: { user_id: ID, plus: true, product_id: 'plus_monthly', expires_at: '2027-01-15T00:00:00.000Z' },
    });
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`https://api.revenuecat.com/v1/subscribers/${ID}`);
    expect(init.method).toBe('GET');
    expect(init.headers.Authorization).toBe('Bearer sk_test');
  });

  it('a non-expiring plus entitlement is Plus with no end date', async () => {
    const f = fakeFetch(200, sub({ plus: { expires_date: null, product_identifier: 'plus_lifetime' } }));
    await expect(fetchPlusEntitlement(ID, 'sk_test', f, NOW)).resolves.toEqual({
      status: 'ok',
      row: { user_id: ID, plus: true, product_id: 'plus_lifetime', expires_at: null },
    });
  });

  it('an expired plus entitlement is not Plus', async () => {
    const f = fakeFetch(200, sub({ plus: { expires_date: '2026-12-01T00:00:00Z', product_identifier: 'plus_monthly' } }));
    await expect(fetchPlusEntitlement(ID, 'sk_test', f, NOW)).resolves.toEqual({
      status: 'ok',
      row: { user_id: ID, plus: false, product_id: 'plus_monthly', expires_at: '2026-12-01T00:00:00.000Z' },
    });
  });

  it('a missing plus entitlement is not Plus', async () => {
    const f = fakeFetch(201, sub({ other: { expires_date: null, product_identifier: 'x' } }));
    await expect(fetchPlusEntitlement(ID, 'sk_test', f, NOW)).resolves.toEqual({
      status: 'ok',
      row: { user_id: ID, plus: false, product_id: null, expires_at: null },
    });
  });

  it('skips without a key and never calls fetch', async () => {
    const f = fakeFetch(200, sub({}));
    await expect(fetchPlusEntitlement(ID, undefined, f, NOW)).resolves.toEqual({ status: 'skipped' });
    expect(f).not.toHaveBeenCalled();
  });

  it('HTTP errors, bad bodies and network errors are failed, never thrown', async () => {
    await expect(fetchPlusEntitlement(ID, 'sk_test', fakeFetch(500, {}), NOW)).resolves.toEqual({ status: 'failed' });
    await expect(fetchPlusEntitlement(ID, 'sk_test', fakeFetch(200, { nope: 1 }), NOW)).resolves.toEqual({ status: 'failed' });
    const boom = jest.fn<GetFetchLike>(async () => {
      throw new Error('offline');
    });
    await expect(fetchPlusEntitlement(ID, 'sk_test', boom, NOW)).resolves.toEqual({ status: 'failed' });
  });
});
