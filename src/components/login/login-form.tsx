import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInUp } from 'react-native-reanimated';

import { AppText, Button, Field, Segmented } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { ThemeOverride, useTheme } from '@/hooks/use-theme';
import { MIN_PASSWORD, validateCredentials, type AuthMode } from '@/lib/credentials';
import { useI18n } from '@/lib/i18n';
import { supabase, supabaseConfigured } from '@/lib/supabase';

import { AppleSignIn } from './apple-sign-in';

/**
 * Dark bottom half: headline, Sign in / Create account, email + password, Sign in with Apple (iOS).
 * If Supabase isn't configured (.env missing) it shows a setup notice instead.
 */
export function LoginForm() {
  const c = useTheme();
  const { t, lang } = useI18n();
  // the bottom half is always dark, so use the dark palette for text there
  const d = Colors.dark;
  const [mode, setMode] = useState<AuthMode>('signin');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  function switchMode(m: AuthMode) {
    setMode(m);
    setError(null);
    setInfo(null);
  }

  async function submit() {
    if (loading) return;
    setError(null);
    setInfo(null);
    const check = validateCredentials(email, password, mode);
    if (check === 'bad_email') return setError(t('err_email'));
    if (check === 'short_password') return setError(mode === 'signup' ? t('err_password', { n: MIN_PASSWORD }) : t('wrong_credentials'));
    setLoading(true);
    if (mode === 'signin') {
      const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
      setLoading(false);
      if (err) setError(err.message === 'Invalid login credentials' ? t('wrong_credentials') : err.message);
      return;
    }
    const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
    setLoading(false);
    if (err) return setError(err.message);
    // with email confirmation on there is no session yet: the user confirms, then signs in
    if (!data.session) {
      setInfo(t('signup_check_email'));
      setMode('signin');
      setPassword('');
    }
  }

  const field = { backgroundColor: c.inverseSoft, color: c.onInverse };

  return (
    <Animated.View entering={FadeInUp.duration(500).delay(120)} style={styles.bottom}>
      <AppText variant="display" color={d.text} style={{ fontSize: 40, lineHeight: lang === 'th' ? 60 : 46 }}>
        {t('login_title1')}
        {'\n'}
        <AppText variant="display" color={d.textSecondary} style={{ fontSize: 40, lineHeight: lang === 'th' ? 60 : 46 }}>
          {t('login_title2')}
        </AppText>
      </AppText>
      <AppText color={d.textSecondary} style={{ marginTop: Spacing.md, marginBottom: Spacing.xl }}>
        {t('login_sub')}
      </AppText>

      {!supabaseConfigured ? (
        <View style={[styles.notice, { backgroundColor: c.inverseSoft }]}>
          <AppText weight="semibold" color={d.text}>
            {t('setup_title')}
          </AppText>
          <AppText variant="caption" color={d.textSecondary} style={{ marginTop: Spacing.xs }}>
            {t('setup_body')}
          </AppText>
        </View>
      ) : (
        <View style={{ gap: Spacing.sm }}>
          <ThemeOverride scheme="dark">
            <Segmented<AuthMode>
              options={[
                { value: 'signin', label: t('sign_in') },
                { value: 'signup', label: t('create_account') },
              ]}
              value={mode}
              onChange={switchMode}
            />
          </ThemeOverride>
          <Field
            style={field}
            placeholder={t('email')}
            placeholderTextColor={d.textSecondary}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            textContentType="emailAddress"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            style={field}
            placeholder={mode === 'signup' ? t('password_new', { n: MIN_PASSWORD }) : t('password')}
            placeholderTextColor={d.textSecondary}
            secureTextEntry
            autoComplete={mode === 'signup' ? 'new-password' : 'current-password'}
            textContentType={mode === 'signup' ? 'newPassword' : 'password'}
            value={password}
            onChangeText={setPassword}
            onSubmitEditing={submit}
          />
          {error ? <AppText color={d.danger}>{error}</AppText> : null}
          {info ? <AppText color={d.text}>{info}</AppText> : null}
          <View style={{ marginTop: Spacing.sm, gap: Spacing.sm }}>
            {/* white button on the dark half: borrow the dark palette */}
            <ThemeOverride scheme="dark">
              <Button
                label={mode === 'signup' ? t('create_account') : t('sign_in')}
                icon="arrowRight"
                onPress={submit}
                loading={loading}
                disabled={!email || !password}
              />
            </ThemeOverride>
            <AppleSignIn onError={setError} disabled={loading} />
          </View>
          {mode === 'signup' ? (
            <AppText variant="caption" color={d.textSecondary} style={{ textAlign: 'center', marginTop: Spacing.sm }}>
              {t('signup_hint')}
            </AppText>
          ) : null}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bottom: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl },
  notice: { borderRadius: Radius.md, padding: Spacing.lg },
});
