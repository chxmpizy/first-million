import { describe, expect, it, jest } from '@jest/globals';

import { appleNonce } from '@/lib/apple-nonce';

// a different byte pattern on every call; the "digest" tags the input so the test sees what was hashed
let mockCalls = 0;
jest.mock('expo-crypto', () => ({
  CryptoDigestAlgorithm: { SHA256: 'SHA-256' },
  CryptoEncoding: { HEX: 'hex' },
  getRandomBytes: (n: number) => Uint8Array.from({ length: n }, (_, i) => (i * 7 + ++mockCalls) % 256),
  digestStringAsync: async (alg: string, data: string, opts?: { encoding?: string }) => `${alg}/${opts?.encoding}:${data}`,
}));

describe('appleNonce', () => {
  it('gives a 32-byte hex raw nonce and its SHA-256 hex for Apple', async () => {
    const a = await appleNonce();
    expect(a.raw).toMatch(/^[0-9a-f]{64}$/);
    expect(a.hashed).toBe(`SHA-256/hex:${a.raw}`);
    const b = await appleNonce();
    expect(b.raw).not.toBe(a.raw);
  });
});
