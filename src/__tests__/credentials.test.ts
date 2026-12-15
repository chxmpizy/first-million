import { describe, expect, it } from '@jest/globals';

import { authErrorKey, MIN_PASSWORD, validateCredentials, validateRecovery } from '@/lib/credentials';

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

describe('validateRecovery', () => {
  it('needs a numeric code of at least 6 digits', () => {
    expect(validateRecovery('12345', '12345678')).toBe('bad_code');
    expect(validateRecovery('12a456', '12345678')).toBe('bad_code');
    expect(validateRecovery(' 123456 ', '12345678')).toBe('ok');
  });
  it('needs a new password of at least 8 characters (same rule as sign-up)', () => {
    expect(validateRecovery('123456', '1234567')).toBe('short_password');
    expect(validateRecovery('123456', '12345678')).toBe('ok');
  });
});

describe('authErrorKey', () => {
  it('maps common Supabase auth error codes to i18n keys', () => {
    expect(authErrorKey('over_email_send_rate_limit')).toBe('err_rate_limit');
    expect(authErrorKey('user_already_exists')).toBe('err_user_exists');
    expect(authErrorKey('email_exists')).toBe('err_user_exists');
    expect(authErrorKey('weak_password')).toBe('err_weak_password');
    expect(authErrorKey('invalid_credentials')).toBe('wrong_credentials');
    expect(authErrorKey('otp_expired')).toBe('reset_bad_code');
  });

  it('unknown or missing codes give null (the caller shows the raw message)', () => {
    expect(authErrorKey('unexpected_failure')).toBeNull();
    expect(authErrorKey(undefined)).toBeNull();
  });
});
