import { StyleSheet, View } from "react-native";

import { AppText, Card, Chip } from "@/components/ui";
import { Spacing } from "@/constants/theme";
import type { Phase } from "@/data/roadmap";
import { useTheme } from "@/hooks/use-theme";
import { useI18n } from "@/lib/i18n";

/** One phase of the 2-year plan with its bullet points. The first phase is drawn dark */
export function PhaseCard({ phase, index }: { phase: Phase; index: number }) {
  const c = useTheme();
  const { t } = useI18n();
  const first = index === 0;
  return (
    <Card index={index} tone={first ? "inverse" : "surface"}>
      <View style={styles.phaseHead}>
        <Chip
          label={t("phase_n", { n: index + 1 })}
          tone={first ? "inverse" : "inverse"}
        />
        <AppText variant="caption" color={first ? c.inverseMuted : undefined}>
          {phase.period}
        </AppText>
      </View>
      <AppText
        variant="heading"
        weight="semibold"
        color={first ? c.onInverse : undefined}
        style={{ marginBottom: Spacing.sm }}
      >
        {phase.title}
      </AppText>
      {phase.points.map((pt) => (
        <View key={pt} style={styles.bullet}>
          <View style={[styles.dot, { backgroundColor: c.accent }]} />
          <AppText
            style={{ flex: 1 }}
            color={first ? c.inverseMuted : c.textSecondary}
          >
            {pt}
          </AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  phaseHead: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: Spacing.md,
  },
  bullet: { flexDirection: "row", gap: Spacing.sm, marginBottom: 6 },
  dot: { width: 6, height: 6, borderRadius: 3, marginTop: 9 },
});
