import { ActivityIndicator, StyleSheet, View } from "react-native";
import Animated, { FadeIn, LinearTransition } from "react-native-reanimated";

import { AppText, PressableScale } from "@/components/ui";
import { OnTint, Spacing } from "@/constants/theme";
import { useTheme } from "@/hooks/use-theme";

/**
 * Full-width answer pill. Plain with a small colour dot when off; filled with its colour when picked.
 * `tint` is this answer's own colour (tintAt(index)); without it a picked pill is solid black.
 * `detail` only shows on a picked pill (a short "why this helps" line).
 */
export function PillOption({
  label,
  detail,
  meta,
  selected,
  multi,
  tint,
  onPress,
}: {
  label: string;
  detail?: string;
  meta?: string;
  selected: boolean;
  multi?: boolean;
  tint?: string;
  onPress: () => void;
}) {
  const c = useTheme();
  const open = selected && !!(detail || meta);
  const fill = selected ? (tint ?? c.primary) : c.surface;
  const ink = selected ? (tint ? OnTint : c.onPrimary) : c.text;
  return (
    <Animated.View layout={LinearTransition.duration(220)}>
      <PressableScale
        haptic
        scaleTo={0.98}
        onPress={onPress}
        accessibilityRole={multi ? "checkbox" : "radio"}
        accessibilityState={multi ? { checked: selected } : { selected }}
        aria-checked={selected}
        style={[
          styles.pill,
          open && styles.open,
          { backgroundColor: fill },
        ]}
      >
        {tint && !selected ? (
          <View style={[styles.dot, { backgroundColor: tint }]} />
        ) : null}
        <AppText weight="medium" color={ink} style={styles.center}>
          {label}
        </AppText>
        {open ? (
          <Animated.View entering={FadeIn.duration(220)}>
            {detail ? (
              <AppText
                variant="caption"
                color={ink}
                style={[styles.center, { marginTop: 4, opacity: 0.85 }]}
              >
                {detail}
              </AppText>
            ) : null}
            {meta ? (
              <AppText
                variant="label"
                color={ink}
                style={[styles.center, { marginTop: 4, opacity: 0.6 }]}
              >
                {meta}
              </AppText>
            ) : null}
          </Animated.View>
        ) : null}
      </PressableScale>
    </Animated.View>
  );
}

/** The big black pill at the bottom of every screen. It fills its parent's width; the parent sets the size */
export function PillButton({
  label,
  onPress,
  disabled,
  loading,
  tone = "primary",
}: {
  label: string;
  onPress: () => void;
  disabled?: boolean;
  loading?: boolean;
  tone?: "primary" | "plain";
}) {
  const c = useTheme();
  const plain = tone === "plain";
  return (
    <PressableScale
      haptic
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={[
        styles.button,
        {
          backgroundColor: plain ? "transparent" : c.primary,
          opacity: disabled ? 0.35 : 1,
        },
      ]}
    >
      {loading ? (
        <ActivityIndicator color={plain ? c.text : c.onPrimary} />
      ) : (
        <AppText
          weight="medium"
          color={plain ? c.textSecondary : c.onPrimary}
          style={{ fontSize: 17 }}
        >
          {label}
        </AppText>
      )}
    </PressableScale>
  );
}

/** Small grey line under the answers */
export function Footnote({ text }: { text: string }) {
  return (
    <View style={{ paddingHorizontal: Spacing.xl, marginTop: Spacing.lg }}>
      <AppText variant="caption" style={styles.center}>
        {text}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  pill: {
    minHeight: 62,
    borderRadius: 31,
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.md,
    justifyContent: "center",
  },
  open: { borderRadius: 26, paddingVertical: Spacing.lg },
  center: { textAlign: "center" },
  button: {
    height: 58,
    borderRadius: 29,
    alignItems: "center",
    justifyContent: "center",
    width: "100%",
  },
  dot: {
    position: "absolute",
    left: Spacing.xl,
    top: "50%",
    width: 10,
    height: 10,
    marginTop: -5,
    borderRadius: 5,
  },
});
