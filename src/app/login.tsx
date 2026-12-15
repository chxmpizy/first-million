/**
 * Login screen.
 *
 * Parts (components in src/components/login/):
 *   Intro       welcome screen (wordmark, drawing, Begin), shown once before the first login
 *   LoginHero   light top half: language toggle + sample tasks
 *   LoginForm   dark bottom half: headline, Sign in / Create account (email + password),
 *               Sign in with Apple on iOS
 *
 * Sign-up is open (Supabase → Authentication → "Allow new users to sign up"; see README).
 */
import { KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { Intro, LoginForm, LoginHero, useIntroSeen } from '@/components/login';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export default function LoginScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const [introSeen, markIntroSeen] = useIntroSeen();
  if (!introSeen) return <Intro onDone={markIntroSeen} />;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.inverse }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{ flexGrow: 1, paddingBottom: insets.bottom + Spacing.xl }}>
        <View style={styles.inner}>
          <LoginHero />
          <LoginForm />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  inner: { flex: 1, width: '100%', maxWidth: 520, alignSelf: 'center' },
});
