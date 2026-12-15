import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

import { AppText, Button, Field, Segmented } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { ThemeOverride, useTheme } from '@/hooks/use-theme';
import { authErrorKey, MIN_PASSWORD, validateCredentials, validateRecovery, type AuthMode } from '@/lib/credentials';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { completePasswordReset } from '@/lib/password-reset';
import { supabase, supabaseConfigured } from '@/lib/supabase';

import { AppleSignIn } from './apple-sign-in';

/**
 * Dark bottom half: headline, Sign in / Create account, email + password, Sign in with Apple (iOS).
 * If Supabase isn't configured (.env missing) it shows a setup notice instead.
 *
 * "Forgot password?" resets by emailed code (the Supabase "Reset password" template must include
 * {{ .Token }}): email -> resetPasswordForEmail; code + new password -> completePasswordReset
 * (lib/password-reset: verifyOtp, which signs the user in, then updateUser). The new password is asked
 * for together with the code because the root layout leaves the login screen as soon as verifyOtp
 * creates a session; if saving it fails we sign out again and show an alert.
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
  const [reset, setReset] = useState<null | 'email' | 'code'>(null);
  const [code, setCode] = useState('');
  const [newPassword, setNewPassword] = useState('');

  /** a Supabase auth error in the user's language when we know its code, else the server's message */
  const authMessage = (e: { message: string; code?: string }) => {
    const key = authErrorKey(e.code);
    return key ? t(key) : e.message;
  };

  function switchMode(m: AuthMode) {
    setMode(m);
    setError(null);
    setInfo(null);
  }

  function startReset(step: null | 'email') {
    setReset(step);
    setCode('');
    setNewPassword('');
    setError(null);
    setInfo(null);
  }

  async function sendResetCode() {
    if (loading) return;
    setError(null);
    setInfo(null);
    if (validateCredentials(email, 'x', 'signin') === 'bad_email') return setError(t('err_email'));
    setLoading(true);
    const { error: err } = await supabase.auth.resetPasswordForEmail(email.trim());
    setLoading(false);
    if (err) return setError(authMessage(err));
    setReset('code');
    setInfo(t('reset_code_sent'));
  }

  async function setPasswordWithCode() {
    if (loading) return;
    setError(null);
    setInfo(null);
    const check = validateRecovery(code, newPassword);
    if (check === 'bad_code') return setError(t('reset_bad_code'));
    if (check === 'short_password') return setError(t('err_password', { n: MIN_PASSWORD }));
    setLoading(true);
    const out = await completePasswordReset(email, code, newPassword, supabase.auth);
    setLoading(false);
    if (out.ok) return;
    if (out.step === 'verify') return setError(t('reset_bad_code'));
    // verifyOtp had signed in, so this screen may be gone: completePasswordReset signed out again
    // and an alert survives the switch back to login
    const key = authErrorKey(out.code);
    notify(t('reset_title'), key ? `${t(key)} ${t('reset_save_failed')}` : t('reset_save_failed'));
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
      if (err) setError(err.message === 'Invalid login credentials' ? t('wrong_credentials') : authMessage(err));
      return;
    }
    const { data, error: err } = await supabase.auth.signUp({ email: email.trim(), password });
    setLoading(false);
    if (err) return setError(authMessage(err));
    // with email confirmation on there is no session yet: the user confirms, then signs in
    if (!data.session) {
      setInfo(t('signup_check_email'));
      setMode('signin');
      setPassword('');
    }
  }

  const field = { backgroundColor: c.inverseSoft, color: c.onInverse };

  return (
    <Animated.View
      entering={FadeInUp.duration(500).delay(120)}
      style={styles.bottom}
    >
      <AppText
        variant="display"
        color={d.text}
        style={{ fontSize: 35, lineHeight: lang === "th" ? 60 : 46 }}
      >
        {t("login_title1")}
        {"\n"}
        <AppText
          variant="display"
          color={d.textSecondary}
          style={{ fontSize: 35, lineHeight: lang === "th" ? 60 : 46 }}
        >
          {t("login_title2")}
        </AppText>
      </AppText>
      <AppText
        color={d.textSecondary}
        style={{ marginTop: Spacing.md, marginBottom: Spacing.xl }}
      >
        {t("login_sub")}
      </AppText>

      {!supabaseConfigured ? (
        <View style={[styles.notice, { backgroundColor: c.inverseSoft }]}>
          <AppText weight="semibold" color={d.text}>
            {t("setup_title")}
          </AppText>
          <AppText
            variant="caption"
            color={d.textSecondary}
            style={{ marginTop: Spacing.xs }}
          >
            {t("setup_body")}
          </AppText>
        </View>
      ) : reset ? (
        <View style={{ gap: Spacing.sm }}>
          <AppText weight="semibold" color={d.text}>
            {t('reset_title')}
          </AppText>
          <AppText variant="caption" color={d.textSecondary}>
            {reset === 'email' ? t('reset_email_hint') : t('reset_code_hint')}
          </AppText>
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
            editable={reset === 'email'}
            onSubmitEditing={reset === 'email' ? sendResetCode : undefined}
          />
          {reset === 'code' ? (
            <>
              <Field
                style={field}
                placeholder={t('reset_code')}
                placeholderTextColor={d.textSecondary}
                keyboardType="number-pad"
                autoComplete="one-time-code"
                textContentType="oneTimeCode"
                maxLength={10}
                value={code}
                onChangeText={setCode}
              />
              <Field
                style={field}
                placeholder={t('password_new', { n: MIN_PASSWORD })}
                placeholderTextColor={d.textSecondary}
                secureTextEntry
                autoComplete="new-password"
                textContentType="newPassword"
                value={newPassword}
                onChangeText={setNewPassword}
                onSubmitEditing={setPasswordWithCode}
              />
            </>
          ) : null}
          {error ? <AppText color={d.danger}>{error}</AppText> : null}
          {info ? <AppText color={d.text}>{info}</AppText> : null}
          <View style={{ marginTop: Spacing.sm, gap: Spacing.sm }}>
            <ThemeOverride scheme="dark">
              {reset === 'email' ? (
                <Button label={t('reset_send')} icon="arrowRight" onPress={sendResetCode} loading={loading} disabled={!email} />
              ) : (
                <Button
                  label={t('reset_save')}
                  icon="arrowRight"
                  onPress={setPasswordWithCode}
                  loading={loading}
                  disabled={!code || !newPassword}
                />
              )}
            </ThemeOverride>
            {reset === 'code' ? (
              <AppText
                variant="caption"
                color={d.textSecondary}
                style={styles.link}
                accessibilityRole="button"
                onPress={sendResetCode}>
                {t('reset_resend')}
              </AppText>
            ) : null}
            <AppText
              variant="caption"
              color={d.textSecondary}
              style={styles.link}
              accessibilityRole="button"
              onPress={() => startReset(null)}>
              {t('reset_back')}
            </AppText>
          </View>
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
          {mode === 'signin' ? (
            <AppText
              variant="caption"
              color={d.textSecondary}
              style={styles.link}
              accessibilityRole="button"
              onPress={() => startReset('email')}>
              {t('forgot_password')}
            </AppText>
          ) : null}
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
  link: { textAlign: 'center', paddingVertical: Spacing.sm, textDecorationLine: 'underline' },
});
