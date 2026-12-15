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
