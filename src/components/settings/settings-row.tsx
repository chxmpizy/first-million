import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Icon, PressableScale, type IconName } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** One tappable Settings line: icon, label (+ optional detail), chevron */
export function SettingsRow({
  icon,
  label,
  detail,
  onPress,
  danger,
  loading,
  disabled,
}: {
  icon: IconName;
  label: string;
  detail?: string;
  onPress: () => void;
  danger?: boolean;
  loading?: boolean;
  disabled?: boolean;
}) {
  const c = useTheme();
  const fg = danger ? c.danger : c.text;
  return (
    <PressableScale
      accessibilityRole="button"
      accessibilityLabel={detail ? `${label}, ${detail}` : label}
      accessibilityState={{ disabled: !!disabled || !!loading }}
      disabled={disabled || loading}
      onPress={onPress}
      haptic
      style={[styles.row, { backgroundColor: c.surface, opacity: disabled ? 0.4 : 1 }]}>
      <Icon name={icon} size={20} color={fg} />
      <View style={{ flex: 1 }}>
        <AppText weight="medium" color={fg}>
          {label}
        </AppText>
        {detail ? <AppText variant="caption">{detail}</AppText> : null}
      </View>
      {loading ? <ActivityIndicator color={fg} /> : <Icon name="chevronRight" size={16} color={c.textSecondary} />}
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.md + 2,
    marginBottom: Spacing.md,
  },
});
