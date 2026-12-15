import { describe, expect, it, jest } from '@jest/globals';

import { deleteRcCustomer, type FetchLike } from '../rc-delete';

const ID = '3f1c2b4a-9d8e-4f7a-8b6c-1a2b3c4d5e6f';

function fakeFetch(status: number) {
  return jest.fn<FetchLike>(async () => ({ ok: status >= 200 && status < 300, status }));
}

describe('deleteRcCustomer', () => {
  it('sends DELETE to the subscriber URL with the secret key as a Bearer token', async () => {
    const f = fakeFetch(200);
    await expect(deleteRcCustomer(ID, 'sk_test', f)).resolves.toBe('deleted');
    expect(f).toHaveBeenCalledTimes(1);
    const [url, init] = f.mock.calls[0];
    expect(url).toBe(`https://api.revenuecat.com/v1/subscribers/${ID}`);
    expect(init.method).toBe('DELETE');
    expect(init.headers.Authorization).toBe('Bearer sk_test');
  });

  it('encodes the user id in the URL', async () => {
    const f = fakeFetch(200);
    await deleteRcCustomer('a/b c', 'sk_test', f);
    expect(f.mock.calls[0][0]).toBe('https://api.revenuecat.com/v1/subscribers/a%2Fb%20c');
  });

  it('404 means the customer never existed', async () => {
    await expect(deleteRcCustomer(ID, 'sk_test', fakeFetch(404))).resolves.toBe('not_found');
  });

  it('skips without a key and never calls fetch', async () => {
    const f = fakeFetch(200);
    await expect(deleteRcCustomer(ID, undefined, f)).resolves.toBe('skipped');
    await expect(deleteRcCustomer(ID, '', f)).resolves.toBe('skipped');
    expect(f).not.toHaveBeenCalled();
  });

  it('other statuses and network errors are failed, never thrown', async () => {
    await expect(deleteRcCustomer(ID, 'sk_test', fakeFetch(500))).resolves.toBe('failed');
    const boom = jest.fn<FetchLike>(async () => {
      throw new Error('offline');
    });
    await expect(deleteRcCustomer(ID, 'sk_test', boom)).resolves.toBe('failed');
  });
});
