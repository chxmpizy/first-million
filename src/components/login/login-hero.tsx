import { StyleSheet, View } from "react-native";
import Animated, { FadeInDown } from "react-native-reanimated";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { LangToggle } from "@/components/lang-toggle";
import { AppText, CheckCircle, Icon, type IconName } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";
import { useI18n, type TKey } from "@/lib/i18n";

const PREVIEW: {
  label: TKey;
  sub: string | TKey;
  done: boolean;
  icon: IconName;
}[] = [
  { label: "preview_1", sub: "18:30", done: true, icon: "chat" },
  { label: "preview_2", sub: "06:15", done: true, icon: "sparkles" },
  { label: "preview_3", sub: "preview_3_sub", done: false, icon: "goals" },
];

/** Light top half of the login screen: language toggle + three tilted sample tasks */
export function LoginHero() {
  const c = useTheme();
  const { t, lang, setLang } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <Animated.View
      entering={FadeInDown.duration(500)}
      style={[
        styles.hero,
        { backgroundColor: c.background, paddingTop: insets.top + Spacing.lg },
      ]}
    >
      <View style={styles.langRow}>
        <LangToggle lang={lang} onChange={setLang} />
      </View>
      {PREVIEW.map((p, i) => (
        <View
          key={p.label}
          style={[
            styles.previewRow,
            {
              backgroundColor: c.surface,
              marginLeft: i * 18,
              transform: [{ rotate: `${(i - 1) * -2}deg` }],
            },
          ]}
        >
          <View
            style={[
              styles.previewIcon,
              { backgroundColor: i === 2 ? c.accent : c.background },
            ]}
          >
            <Icon
              name={p.icon}
              size={18}
              color={i === 2 ? c.onAccent : c.text}
            />
          </View>
          <View style={{ flex: 1 }}>
            <AppText weight="medium">{t(p.label)}</AppText>
            <AppText variant="caption">
              {p.sub.includes(":") ? p.sub : t(p.sub as TKey)}
            </AppText>
          </View>
          <CheckCircle checked={p.done} />
        </View>
      ))}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  hero: {
    borderBottomLeftRadius: Radius.lg + 12,
    borderBottomRightRadius: Radius.lg + 12,
    paddingHorizontal: Spacing.xl,
    paddingBottom: Spacing.xxl,
    gap: Spacing.sm,
  },
  langRow: {
    flexDirection: "row",
    justifyContent: "flex-end",
    marginBottom: Spacing.sm,
  },
  previewRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.md,
    padding: Spacing.md,
    borderRadius: Radius.pill,
    maxWidth: 320,
  },
  previewIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: "center",
    justifyContent: "center",
  },
});
