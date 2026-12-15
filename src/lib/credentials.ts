/** Email + password checks for the login screen (pure, no imports). */

export type AuthMode = 'signin' | 'signup';
export type CredentialCheck = 'ok' | 'bad_email' | 'short_password';

/** New accounts need at least this many characters */
export const MIN_PASSWORD = 8;

// something@something.something, no spaces
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Sign-up needs a real-looking email and a password of MIN_PASSWORD+ characters.
 * Sign-in only needs a non-empty password (older accounts may have a shorter one).
 */
export function validateCredentials(email: string, password: string, mode: AuthMode): CredentialCheck {
  if (!EMAIL_RE.test(email.trim())) return 'bad_email';
  if (mode === 'signup' ? password.length < MIN_PASSWORD : password.length === 0) return 'short_password';
  return 'ok';
}

export type RecoveryCheck = 'ok' | 'bad_code' | 'short_password';

/**
 * Password reset by emailed code: the code is digits only (6 by default in Supabase), the new
 * password follows the sign-up rule (validateCredentials with 'signup').
 */
export function validateRecovery(code: string, newPassword: string): RecoveryCheck {
  if (!/^\d{6,10}$/.test(code.trim())) return 'bad_code';
  if (validateCredentials('a@b.co', newPassword, 'signup') === 'short_password') return 'short_password';
  return 'ok';
}

export type AuthErrorKey = 'err_rate_limit' | 'err_user_exists' | 'err_weak_password' | 'wrong_credentials' | 'reset_bad_code';

const AUTH_ERROR_KEYS: Record<string, AuthErrorKey> = {
  over_email_send_rate_limit: 'err_rate_limit',
  user_already_exists: 'err_user_exists',
  email_exists: 'err_user_exists',
  weak_password: 'err_weak_password',
  invalid_credentials: 'wrong_credentials',
  otp_expired: 'reset_bad_code',
};

/** i18n key for a common Supabase auth error `code`, or null (then show the server's message) */
export function authErrorKey(code: string | undefined): AuthErrorKey | null {
  return (code && AUTH_ERROR_KEYS[code]) || null;
}
