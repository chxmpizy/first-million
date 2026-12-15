import { useState } from "react";
import { StyleSheet, View } from "react-native";
import Animated, { FadeInUp } from "react-native-reanimated";

import { AppText, Button, Field } from "@/components/ui";
import { Colors, Radius, Spacing } from "@/constants/theme";
import { ThemeOverride, useTheme } from "@/hooks/use-theme";
import { useI18n } from "@/lib/i18n";
import { supabase, supabaseConfigured } from "@/lib/supabase";

/**
 * Dark bottom half: headline, email + password, Sign in.
 * If Supabase isn't configured (.env missing) it shows a setup notice instead.
 */
export function LoginForm() {
  const c = useTheme();
  const { t, lang } = useI18n();
  // the bottom half is always dark, so use the dark palette for text there
  const d = Colors.dark;
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function signIn() {
    setLoading(true);
    setError(null);
    const { error: err } = await supabase.auth.signInWithPassword({
      email: email.trim(),
      password,
    });
    setLoading(false);
    if (err)
      setError(
        err.message === "Invalid login credentials"
          ? t("wrong_credentials")
          : err.message,
      );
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
      ) : (
        <View style={{ gap: Spacing.sm }}>
          <Field
            style={field}
            placeholder={t("email")}
            placeholderTextColor={d.textSecondary}
            autoCapitalize="none"
            autoComplete="email"
            keyboardType="email-address"
            value={email}
            onChangeText={setEmail}
          />
          <Field
            style={field}
            placeholder={t("password")}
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
              <Button
                label={t("sign_in")}
                icon="arrowRight"
                onPress={signIn}
                loading={loading}
                disabled={!email || !password}
              />
            </ThemeOverride>
          </View>
          {/* <AppText
            variant="caption"
            color={d.textSecondary}
            style={{ textAlign: "center", marginTop: Spacing.sm }}
          >
            {t("login_hint")}
          </AppText> */}
        </View>
      )}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  bottom: { paddingHorizontal: Spacing.xl, paddingTop: Spacing.xxl },
  notice: { borderRadius: Radius.md, padding: Spacing.lg },
});
