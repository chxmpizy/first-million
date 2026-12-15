import * as AppleAuthentication from 'expo-apple-authentication';
import { useEffect, useState } from 'react';
import { Platform } from 'react-native';

import { appleNonce } from '@/lib/apple-nonce';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';

/**
 * Sign in with Apple (iOS only). Renders nothing on Android / web, or when the device can't use it.
 * Apple's identity token goes to Supabase (signInWithIdToken) with a nonce (hashed to Apple, raw to
 * Supabase); the auth listener then opens the app.
 * Cancelling the Apple sheet is silent.
 */
export function AppleSignIn({ onError, disabled }: { onError: (message: string | null) => void; disabled?: boolean }) {
  const { t } = useI18n();
  const [available, setAvailable] = useState(false);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (Platform.OS !== 'ios') return;
    let alive = true;
    AppleAuthentication.isAvailableAsync()
      .then((ok) => alive && setAvailable(ok))
      .catch(() => {});
    return () => {
      alive = false;
    };
  }, []);

  async function signIn() {
    if (busy || disabled) return;
    setBusy(true);
    onError(null);
    try {
      // email only: the app never needs the Apple name (the profile has its own optional name)
      // Apple gets the hashed nonce, Supabase the raw one (it checks the hash inside the token)
      const nonce = await appleNonce();
      const credential = await AppleAuthentication.signInAsync({
        requestedScopes: [AppleAuthentication.AppleAuthenticationScope.EMAIL],
        nonce: nonce.hashed,
      });
      if (!credential.identityToken) throw new Error(t('apple_failed'));
      const { error } = await supabase.auth.signInWithIdToken({
        provider: 'apple',
        token: credential.identityToken,
        nonce: nonce.raw,
      });
      if (error) throw error;
    } catch (e) {
      if ((e as { code?: string })?.code !== 'ERR_REQUEST_CANCELED') {
        onError((e as Error)?.message || t('apple_failed'));
      }
    } finally {
      setBusy(false);
    }
  }

  if (!available) return null;
  return (
    <AppleAuthentication.AppleAuthenticationButton
      buttonType={AppleAuthentication.AppleAuthenticationButtonType.CONTINUE}
      buttonStyle={AppleAuthentication.AppleAuthenticationButtonStyle.WHITE}
      cornerRadius={27}
      style={{ width: '100%', height: 54, opacity: busy || disabled ? 0.5 : 1 }}
      onPress={signIn}
    />
  );
}
