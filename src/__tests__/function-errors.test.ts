import { describe, expect, it } from '@jest/globals';

import { CoachError, coachErrorFrom, errorBody, PlanError, planErrorFrom } from '@/lib/function-errors';

/** an invoke error as supabase-js gives it: FunctionsHttpError with the Response in context */
const httpError = (status: number, body: string) => ({ message: `status ${status}`, context: new Response(body, { status }) });

describe('errorBody', () => {
  it('reads the JSON body of an HTTP error', async () => {
    expect(await errorBody(httpError(429, JSON.stringify({ error: 'limit_reached' })))).toEqual({ error: 'limit_reached' });
  });

  it('gives {} for a non-JSON body, a JSON non-object, or no Response (network error)', async () => {
    expect(await errorBody(httpError(502, '<html>bad gateway</html>'))).toEqual({});
    expect(await errorBody(httpError(500, '"oops"'))).toEqual({});
    expect(await errorBody(httpError(500, 'null'))).toEqual({});
    expect(await errorBody({ message: 'Failed to send a request to the Edge Function' })).toEqual({});
    expect(await errorBody(null)).toEqual({});
  });
});

describe('coachErrorFrom', () => {
  it('limit_reached keeps the reason and reset time', () => {
    const e = coachErrorFrom(
      { error: 'limit_reached', message: 'Out of reviews', reason: 'free_monthly', next_at: '2027-01-01T00:00:00Z' },
      'status 429',
    );
    expect(e).toBeInstanceOf(CoachError);
    expect(e).toMatchObject({ code: 'limit_reached', message: 'Out of reviews', reason: 'free_monthly', nextAt: '2027-01-01T00:00:00Z' });
  });

  it('drops an unknown reason and a non-string next_at', () => {
    const e = coachErrorFrom({ error: 'limit_reached', reason: 'weekly', next_at: 5 }, 'status 429');
    expect(e.reason).toBeUndefined();
    expect(e.nextAt).toBeUndefined();
  });

  it('no body: code network with the invoke message', () => {
    expect(coachErrorFrom({}, 'Failed to fetch')).toMatchObject({ code: 'network', message: 'Failed to fetch' });
  });

  it('a non-string error field is not used as the code', () => {
    expect(coachErrorFrom({ error: { nested: true } }, 'status 500').code).toBe('network');
  });
});

describe('planErrorFrom', () => {
  it('known codes pass through, with next_at for limit_reached', () => {
    const e = planErrorFrom({ error: 'limit_reached', reason: 'plan_daily', next_at: '2027-01-01T17:00:00Z' }, 'status 429');
    expect(e).toBeInstanceOf(PlanError);
    expect(e).toMatchObject({ code: 'limit_reached', nextAt: '2027-01-01T17:00:00Z', message: 'status 429' });
    expect(planErrorFrom({ error: 'plus_required' }, 'x').code).toBe('plus_required');
    expect(planErrorFrom({ error: 'profile_incomplete' }, 'x').code).toBe('profile_incomplete');
  });

  it('unknown or missing codes become failed', () => {
    expect(planErrorFrom({ error: 'unauthorized' }, 'x').code).toBe('failed');
    expect(planErrorFrom({}, 'x')).toMatchObject({ code: 'failed', nextAt: undefined });
  });
});
