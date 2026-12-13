import { StyleSheet } from 'react-native';

import { AppText, PressableScale } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** Small grey label above a field. `top` adds space when it isn't the first in a card */
export function FieldLabel({ text, top }: { text: string; top?: boolean }) {
  return (
    <AppText variant="label" muted style={{ marginBottom: Spacing.sm, marginTop: top ? Spacing.lg : 0 }}>
      {text}
    </AppText>
  );
}

/** Red message under a field; renders nothing when there is no error */
export function FieldError({ text }: { text: string | null }) {
  const c = useTheme();
  if (!text) return null;
  return (
    <AppText variant="caption" color={c.danger} style={{ marginTop: 4 }}>
      {text}
    </AppText>
  );
}

/** Outlined shortcut pill, e.g. "Every day" / "Weekdays" */
export function QuickPick({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <PressableScale haptic onPress={onPress} accessibilityRole="button" style={[styles.quick, { borderColor: c.border }]}>
      <AppText variant="label" muted>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  quick: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
});
