import { describe, expect, it } from '@jest/globals';

import { MIN_PASSWORD, validateCredentials } from '@/lib/credentials';

describe('validateCredentials', () => {
  it('sign-up needs at least 8 characters', () => {
    expect(MIN_PASSWORD).toBe(8);
    expect(validateCredentials('a@b.co', '1234567', 'signup')).toBe('short_password');
    expect(validateCredentials('a@b.co', '12345678', 'signup')).toBe('ok');
  });

  it('rejects an email without a dot in the domain', () => {
    expect(validateCredentials('a@b', '12345678', 'signup')).toBe('bad_email');
    expect(validateCredentials('ab.co', '12345678', 'signup')).toBe('bad_email');
    expect(validateCredentials('', '12345678', 'signin')).toBe('bad_email');
  });

  it('sign-in accepts any non-empty password (existing accounts may predate the rule)', () => {
    expect(validateCredentials('a@b.co', 'x', 'signin')).toBe('ok');
    expect(validateCredentials('a@b.co', '', 'signin')).toBe('short_password');
  });

  it('trims spaces around the email', () => {
    expect(validateCredentials('  a@b.co ', '12345678', 'signup')).toBe('ok');
  });
});
