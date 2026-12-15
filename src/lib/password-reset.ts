/**
 * Password reset by emailed code: verifyOtp (type 'recovery', which signs the user in) then
 * updateUser({ password }).
 *
 * verifyOtp creates a session, so the root layout leaves the login screen before updateUser
 * answers and an inline error there would be lost. If saving the password fails we sign out on
 * this device (the code is used up, so the user must ask for a new one) and the caller shows an
 * alert. `same_password` means the password already is the new one, so it counts as success.
 */

type AuthErr = { message: string; code?: string } | null;

/** The slice of supabase.auth this needs (passed in so it can be tested without Supabase) */
export type PasswordResetAuth = {
  verifyOtp: (p: { email: string; token: string; type: 'recovery' }) => Promise<{ error: AuthErr }>;
  updateUser: (p: { password: string }) => Promise<{ error: AuthErr }>;
  signOut: (o: { scope: 'local' }) => Promise<{ error: AuthErr }>;
};

export type PasswordResetOutcome =
  | { ok: true }
  | { ok: false; step: 'verify' | 'save'; code: string | undefined; message: string };

const failure = (step: 'verify' | 'save', e: unknown) => ({
  ok: false as const,
  step,
  code: (e as { code?: string } | null)?.code,
  message: (e as { message?: string } | null)?.message ?? String(e),
});

export async function completePasswordReset(
  email: string,
  code: string,
  newPassword: string,
  auth: PasswordResetAuth,
): Promise<PasswordResetOutcome> {
  try {
    const { error } = await auth.verifyOtp({ email: email.trim(), token: code.trim(), type: 'recovery' });
    if (error) return failure('verify', error);
  } catch (e) {
    return failure('verify', e);
  }

  let saveError: unknown = null;
  try {
    const { error } = await auth.updateUser({ password: newPassword });
    if (error && error.code !== 'same_password') saveError = error;
  } catch (e) {
    saveError = e;
  }
  if (!saveError) return { ok: true };

  await auth.signOut({ scope: 'local' }).catch(() => {});
  return failure('save', saveError);
}
