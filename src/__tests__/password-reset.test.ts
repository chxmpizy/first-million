import { beforeEach, describe, expect, it, jest } from '@jest/globals';

import { completePasswordReset, type PasswordResetAuth } from '@/lib/password-reset';

type AuthErr = { message: string; code?: string } | null;

const verifyOtp = jest.fn<(p: { email: string; token: string; type: 'recovery' }) => Promise<{ error: AuthErr }>>();
const updateUser = jest.fn<(p: { password: string }) => Promise<{ error: AuthErr }>>();
const signOut = jest.fn<(o: { scope: 'local' }) => Promise<{ error: AuthErr }>>();
const auth: PasswordResetAuth = { verifyOtp, updateUser, signOut };

describe('completePasswordReset', () => {
  beforeEach(() => {
    verifyOtp.mockReset().mockResolvedValue({ error: null });
    updateUser.mockReset().mockResolvedValue({ error: null });
    signOut.mockReset().mockResolvedValue({ error: null });
  });

  it('verifies the code (trimmed), sets the new password and stays signed in', async () => {
    const out = await completePasswordReset(' a@b.co ', ' 123456 ', 'newpass123', auth);
    expect(out).toEqual({ ok: true });
    expect(verifyOtp).toHaveBeenCalledWith({ email: 'a@b.co', token: '123456', type: 'recovery' });
    expect(updateUser).toHaveBeenCalledWith({ password: 'newpass123' });
    expect(signOut).not.toHaveBeenCalled();
  });

  it('same_password counts as success (the password already is the new one)', async () => {
    updateUser.mockResolvedValue({ error: { message: 'same', code: 'same_password' } });
    const out = await completePasswordReset('a@b.co', '123456', 'newpass123', auth);
    expect(out).toEqual({ ok: true });
    expect(signOut).not.toHaveBeenCalled();
  });

  it('weak_password: signs out on this device and reports a save failure', async () => {
    updateUser.mockResolvedValue({ error: { message: 'Password is too weak', code: 'weak_password' } });
    const out = await completePasswordReset('a@b.co', '123456', 'newpass123', auth);
    expect(out).toEqual({ ok: false, step: 'save', code: 'weak_password', message: 'Password is too weak' });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });

  it('a wrong or expired code stops before updateUser and does not sign out', async () => {
    verifyOtp.mockResolvedValue({ error: { message: 'Token has expired', code: 'otp_expired' } });
    const out = await completePasswordReset('a@b.co', '123456', 'newpass123', auth);
    expect(out).toEqual({ ok: false, step: 'verify', code: 'otp_expired', message: 'Token has expired' });
    expect(updateUser).not.toHaveBeenCalled();
    expect(signOut).not.toHaveBeenCalled();
  });

  it('a thrown updateUser (network) still signs out and reports a save failure', async () => {
    updateUser.mockRejectedValue(new Error('Network request failed'));
    const out = await completePasswordReset('a@b.co', '123456', 'newpass123', auth);
    expect(out).toEqual({ ok: false, step: 'save', code: undefined, message: 'Network request failed' });
    expect(signOut).toHaveBeenCalledWith({ scope: 'local' });
  });
});
