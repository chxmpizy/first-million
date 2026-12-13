import { useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, FadeInUp } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, CheckCircle, Field, Icon, PressableScale, type IconName } from '@/components/ui';
import { Colors, Radius, Spacing } from '@/constants/theme';
import { ThemeOverride, useTheme } from '@/hooks/use-theme';
import { useI18n, type Lang, type TKey } from '@/lib/i18n';
import { supabase, supabaseConfigured } from '@/lib/supabase';

const PREVIEW: { label: TKey; sub: string | TKey; done: boolean; icon: IconName }[] = [
  { label: 'preview_1', sub: '18:30', done: true, icon: 'chat' },
  { label: 'preview_2', sub: '06:15', done: true, icon: 'sparkles' },
  { label: 'preview_3', sub: 'preview_3_sub', done: false, icon: 'goals' },
];

/** Single-user app: no sign-up. Create the account in Supabase → Authentication → Users */
export default function LoginScreen() {
  const c = useTheme();
  const { t, lang, setLang } = useI18n();
  // the bottom half is always dark, so use the dark palette for text there
  const d = Colors.dark;
  const insets = useSafeAreaInsets();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({ email: email.trim(), password });
    setLoading(false);
    if (err) setError(err.message === 'Invalid login credentials' ? t('wrong_credentials') : err.message);
  }

  const field = { backgroundColor: c.inverseSoft, color: c.onInverse };

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.inverse }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + Spacing.xl }}>
        <View style={styles.inner}>
          <Animated.View
            entering={FadeInDown.duration(500)}
            style={[styles.hero, { backgroundColor: c.background, paddingTop: insets.top + Spacing.lg }]}>
            <View style={styles.langRow}>
              <LangToggle lang={lang} onChange={setLang} />
            </View>
            {PREVIEW.map((p, i) => (
              <View
                key={p.label}
                style={[
                  styles.previewRow,
                  { backgroundColor: c.surface, marginLeft: i * 18, transform: [{ rotate: `${(i - 1) * -2}deg` }] },
                ]}>
                <View style={[styles.previewIcon, { backgroundColor: i === 2 ? c.accent : c.background }]}>
                  <Icon name={p.icon} size={18} color={i === 2 ? c.onAccent : c.text} />
                </View>
                <View style={{ flex: 1 }}>
                  <AppText weight="medium">{t(p.label)}</AppText>
                  <AppText variant="caption">{p.sub.includes(':') ? p.sub : t(p.sub as TKey)}</AppText>
                </View>
                <CheckCircle checked={p.done} />
              </View>
            ))}
          </Animated.View>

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
                <Field
                  style={field}
                  placeholder={t('email')}
                  placeholderTextColor={d.textSecondary}
                  autoCapitalize="none"
                  autoComplete="email"
                  keyboardType="email-address"
                  value={email}
                  onChangeText={setEmail}
                />
                <Field
                  style={field}
                  placeholder={t('password')}
                  placeholderTextColor={d.textSecondary}
                  secureTextEntry
                  autoComplete="current-password"
                  value={password}
                  onChangeText={setPassword}
                  onSubmitEditing={signIn}
                />
                {error ? <AppText color={d.danger}>{error}</AppText> : null}
                <View style={{ marginTop: Spacing.sm }}>
                  {/* white button on the dark half: borrow the dark palette */}
                  <ThemeOverride scheme="dark">
                    <Button label={t('sign_in')} icon="arrowRight" onPress={signIn} loading={loading} disabled={!email || !password} />
                  </ThemeOverride>
                </View>
                <AppText variant="caption" color={d.textSecondary} style={{ textAlign: 'center', marginTop: Spacing.sm }}>
                  {t('login_hint')}
                </AppText>
              </View>
            )}
          </Animated.View>
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function LangToggle({ lang, onChange }: { lang: Lang; onChange: (l: Lang) => void }) {
  const c = useTheme();
  return (
    <View style={[styles.toggle, { backgroundColor: c.surface }]}>
      {(['en', 'th'] as const).map((l) => {
        const on = l === lang;
        return (
          <PressableScale
            key={l}
            haptic
            onPress={() => onChange(l)}
            accessibilityRole="button"
            accessibilityState={{ selected: on }}
            style={[styles.toggleItem, on && { backgroundColor: c.primary }]}>
            <AppText variant="label" color={on ? c.onPrimary : c.textSecondary}>
              {l === 'en' ? 'EN' : 'ไทย'}
            </AppText>
          </PressableScale>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
  hero: {
    borderBottomLeftRadius: Radius.lg + 12,
    borderBottomRightRadius: Radius.lg + 12,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  langRow: { flexDirection: 'row', justifyContent: 'flex-end', marginBottom: Spacing.sm },
  toggle: { flexDirection: 'row', borderRadius: Radius.pill, padding: 4, gap: 2 },
  toggleItem: { paddingHorizontal: 14, paddingVertical: 6, borderRadius: Radius.pill },
  previewRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.pill,
    maxWidth: 320,
  },
  previewIcon: { width: 40, height: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  bottom: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl },
  notice: { borderRadius: Radius.md, padding: Spacing.lg },
});
