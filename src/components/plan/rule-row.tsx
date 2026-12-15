import { StyleSheet, View } from "react-native";

import { AppText } from "@/components/ui";
import { Radius, Spacing } from "@/constants/theme";
import type { Rule } from "@/data/roadmap";
import { useTheme } from "@/hooks/use-theme";

/** One numbered rule ("Our rules" list) */
export function RuleRow({ rule, index }: { rule: Rule; index: number }) {
  const c = useTheme();
  return (
    <View style={[styles.rule, { backgroundColor: c.surface }]}>
      <View style={[styles.num, { backgroundColor: c.background }]}>
        <AppText variant="label">{index + 1}</AppText>
      </View>
      <View style={{ flex: 1 }}>
        <AppText weight="medium">{rule.title}</AppText>
        <AppText variant="caption">{rule.detail}</AppText>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  rule: {
    flexDirection: "row",
    gap: Spacing.md,
    padding: Spacing.lg,
    borderRadius: Radius.md,
    marginBottom: Spacing.sm,
  },
  num: {
    width: 30,
    height: 30,
    borderRadius: 15,
    alignItems: "center",
    justifyContent: "center",
  },
});
