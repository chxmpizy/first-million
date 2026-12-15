import { beforeEach, describe, expect, it, jest } from '@jest/globals';
import { AuthApiError, AuthRetryableFetchError } from '@supabase/supabase-js';

import { DeleteAccountError, deleteAccount, subscriptionUrl } from '@/lib/account';
import { settingsPatchToRow } from '@/lib/queries';

const mockInvoke = jest.fn<(...a: unknown[]) => Promise<{ data: unknown; error: unknown }>>();
const mockRefresh = jest.fn<() => Promise<{ data: unknown; error: unknown }>>();
const mockSignOut = jest.fn(async (..._a: unknown[]) => ({ error: null }));
const mockClear = jest.fn(async () => {});

jest.mock('@/lib/supabase', () => ({
  supabase: {
    functions: { invoke: (...a: unknown[]) => mockInvoke(...a) },
    auth: { refreshSession: () => mockRefresh(), signOut: (...a: unknown[]) => mockSignOut(...a) },
  },
}));
jest.mock('@/lib/local-data', () => ({ clearLocalUserData: () => mockClear() }));
jest.mock('@/lib/purchases', () => ({ logOutPurchases: async () => {} }));

/** an invoke error as supabase-js gives it: FunctionsHttpError with the Response in context */
const httpError = (status: number, body: unknown = {}) => ({
  data: null,
  error: { message: `status ${status}`, context: new Response(JSON.stringify(body), { status }) },
});
const ok = { data: { deleted: true }, error: null };

describe('deleteAccount', () => {
  beforeEach(() => {
    mockInvoke.mockReset();
    mockRefresh.mockReset();
    mockSignOut.mockClear();
    mockClear.mockClear();
  });

  it('deletes and signs out locally on success', async () => {
    mockInvoke.mockResolvedValueOnce(ok);
    await deleteAccount();
    expect(mockRefresh).not.toHaveBeenCalled();
    expect(mockClear).toHaveBeenCalledTimes(1);
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('on 401 refreshes the session and retries once', async () => {
    mockInvoke.mockResolvedValueOnce(httpError(401)).mockResolvedValueOnce(ok);
    mockRefresh.mockResolvedValueOnce({ data: { session: {} }, error: null });
    await deleteAccount();
    expect(mockInvoke).toHaveBeenCalledTimes(2);
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('a retry that fails after a good refresh throws and does not sign out', async () => {
    mockInvoke.mockResolvedValueOnce(httpError(401)).mockResolvedValueOnce(httpError(500, { error: 'failed' }));
    mockRefresh.mockResolvedValueOnce({ data: { session: {} }, error: null });
    await expect(deleteAccount()).rejects.toBeInstanceOf(DeleteAccountError);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('a second 401 after a good refresh throws (never treated as deleted)', async () => {
    mockInvoke.mockResolvedValueOnce(httpError(401)).mockResolvedValueOnce(httpError(401));
    mockRefresh.mockResolvedValueOnce({ data: { session: {} }, error: null });
    await expect(deleteAccount()).rejects.toBeInstanceOf(DeleteAccountError);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('on 401 with a refresh the auth server rejects (400/401) treats the account as gone and signs out locally', async () => {
    mockInvoke.mockResolvedValueOnce(httpError(401));
    mockRefresh.mockResolvedValueOnce({
      data: { session: null },
      error: new AuthApiError('Invalid Refresh Token', 400, 'refresh_token_not_found'),
    });
    await deleteAccount();
    expect(mockInvoke).toHaveBeenCalledTimes(1);
    expect(mockSignOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('on 401 with a refresh that fails on the network throws and does not sign out', async () => {
    mockInvoke.mockResolvedValueOnce(httpError(401));
    mockRefresh.mockResolvedValueOnce({
      data: { session: null },
      error: new AuthRetryableFetchError('Failed to fetch', 0),
    });
    await expect(deleteAccount()).rejects.toBeInstanceOf(DeleteAccountError);
    expect(mockSignOut).not.toHaveBeenCalled();
    expect(mockClear).not.toHaveBeenCalled();
  });

  it('on 401 with a refresh that fails with a server error (500) throws and does not sign out', async () => {
    mockInvoke.mockResolvedValueOnce(httpError(401));
    mockRefresh.mockResolvedValueOnce({ data: { session: null }, error: new AuthApiError('boom', 500, undefined) });
    await expect(deleteAccount()).rejects.toBeInstanceOf(DeleteAccountError);
    expect(mockSignOut).not.toHaveBeenCalled();
  });

  it('other errors throw with the server message', async () => {
    mockInvoke.mockResolvedValueOnce(httpError(500, { error: 'failed', message: 'nope' }));
    await expect(deleteAccount()).rejects.toThrow('nope');
    expect(mockRefresh).not.toHaveBeenCalled();
  });
});

describe('subscriptionUrl', () => {
  it("opens the store's own subscription page", () => {
    expect(subscriptionUrl('ios')).toBe('https://apps.apple.com/account/subscriptions');
    expect(subscriptionUrl('android')).toBe('https://play.google.com/store/account/subscriptions');
    expect(subscriptionUrl('web')).toBeNull();
  });
});

describe('settingsPatchToRow', () => {
  it('maps only the given fields to settings columns', () => {
    const row = settingsPatchToRow({ reviewDay: 3 });
    expect(row).toEqual({ review_day: 3, updated_at: expect.any(String) });
  });

  it('maps a profile edit, trimming the name', () => {
    const row = settingsPatchToRow({
      displayName: '  Ann ',
      role: 'student',
      wake: '08:00',
      bed: '01:00',
      workBlocks: [{ days: [1], start: '09:00', end: '12:00', kind: 'study' }],
      skills: ['ai'],
      badHabits: ['lazy'],
    });
    expect(row).toMatchObject({
      display_name: 'Ann',
      role: 'student',
      wake_time: '08:00',
      bed_time: '01:00',
      work_blocks: [{ days: [1], start: '09:00', end: '12:00', kind: 'study' }],
      skills: ['ai'],
      bad_habits: ['lazy'],
    });
    expect(row).not.toHaveProperty('review_day');
  });

  it('a goal date edit writes goal_date and the legacy deadline', () => {
    expect(settingsPatchToRow({ goalDate: '2028-01-01' })).toMatchObject({ goal_date: '2028-01-01', deadline: '2028-01-01' });
  });
});
