import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Icon, PressableScale } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

/** A selectable row: badge on the left, text, tick on the right. `multi` = checkbox, else radio */
export function Option({
  selected,
  onPress,
  title,
  sub,
  meta,
  badge,
  multi,
}: {
  selected: boolean;
  onPress: () => void;
  title: string;
  sub?: string;
  meta?: string;
  badge: ReactNode;
  multi?: boolean;
}) {
  const c = useTheme();
  return (
    <PressableScale
      haptic
      scaleTo={0.98}
      onPress={onPress}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      aria-checked={selected}
      style={[styles.option, { backgroundColor: c.surface, borderColor: selected ? c.primary : 'transparent' }]}>
      {badge}
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText weight="medium">{title}</AppText>
        {sub ? <AppText variant="caption">{sub}</AppText> : null}
        {meta ? (
          <AppText variant="label" muted style={{ marginTop: 2 }}>
            {meta}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          styles.tick,
          multi ? { borderRadius: 8 } : null,
          { backgroundColor: selected ? c.primary : 'transparent', borderColor: selected ? c.primary : c.border },
        ]}>
        {selected ? <Icon name="check" size={14} color={c.onPrimary} /> : null}
      </View>
    </PressableScale>
  );
}

/** Round badge with short text (e.g. "EN") */
export function Badge({ text }: { text: string }) {
  const c = useTheme();
  return (
    <View style={[optionStyles.badge, { backgroundColor: c.background }]}>
      <AppText variant="label">{text}</AppText>
    </View>
  );
}

/** Round icon badge used by the pack and reason options */
export function IconBadge({ children, color }: { children: ReactNode; color: string }) {
  return <View style={[optionStyles.badge, { backgroundColor: color }]}>{children}</View>;
}

export const optionStyles = StyleSheet.create({
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});

const styles = StyleSheet.create({
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, paddingRight: Spacing.lg, borderRadius: Radius.md + 4, borderWidth: 1.5 },
  tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
});
