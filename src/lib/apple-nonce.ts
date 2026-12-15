import * as Crypto from 'expo-crypto';

/**
 * Nonce for Sign in with Apple: Apple gets the SHA-256 hex (it goes into the identity token),
 * Supabase gets the raw value and checks that its hash matches the token. Stops token replay.
 */
export async function appleNonce(): Promise<{ raw: string; hashed: string }> {
  const raw = Array.from(Crypto.getRandomBytes(32), (b) => b.toString(16).padStart(2, '0')).join('');
  const hashed = await Crypto.digestStringAsync(Crypto.CryptoDigestAlgorithm.SHA256, raw, {
    encoding: Crypto.CryptoEncoding.HEX,
  });
  return { raw, hashed };
}
