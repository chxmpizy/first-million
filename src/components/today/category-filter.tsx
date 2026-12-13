import { ScrollView, StyleSheet, View } from 'react-native';

import { CATEGORY_ICON, categoryLabel } from '@/components/task-item';
import { AppText, Chip, Icon, PressableScale } from '@/components/ui';
import { CategoryColors, Radius, Spacing } from '@/constants/theme';
import type { Category } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

export type CategoryFilterValue = Category | 'all';

/** Horizontal chips "All N" + one per category of the day. Hidden when there is only one category */
export function CategoryFilter({
  categories,
  total,
  value,
  onChange,
}: {
  categories: Category[];
  total: number;
  value: CategoryFilterValue;
  onChange: (v: CategoryFilterValue) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  if (categories.length <= 1) return null;
  return (
    <ScrollView
      horizontal
      showsHorizontalScrollIndicator={false}
      style={{ marginHorizontal: -Spacing.lg, marginBottom: Spacing.md }}
      contentContainerStyle={{ gap: Spacing.sm, paddingHorizontal: Spacing.lg }}>
      <Chip label={`${t('all')} ${total}`} selected={value === 'all'} onPress={() => onChange('all')} />
      {categories.map((cat) => (
        <PressableScale
          key={cat}
          haptic
          onPress={() => onChange(value === cat ? 'all' : cat)}
          accessibilityRole="button"
          accessibilityState={{ selected: value === cat }}
          style={[styles.filter, { backgroundColor: value === cat ? c.primary : c.surface }]}>
          <View style={[styles.filterDot, { backgroundColor: CategoryColors[cat] }]}>
            <Icon name={CATEGORY_ICON[cat]} size={11} color={c.onAccent} />
          </View>
          <AppText variant="label" color={value === cat ? c.onPrimary : c.text}>
            {t(categoryLabel(cat))}
          </AppText>
        </PressableScale>
      ))}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  filter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 6, paddingRight: 14, paddingVertical: 6, borderRadius: Radius.pill },
  filterDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
});
