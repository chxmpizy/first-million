import { StyleSheet, View } from 'react-native';

import { CATEGORY_ICON, categoryLabel } from '@/components/task-item';
import { AppText, Card, Field, Icon, PressableScale } from '@/components/ui';
import { CategoryColors, Radius, Spacing } from '@/constants/theme';
import { CATEGORIES, type Category } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

import { FieldError, FieldLabel } from './form-parts';

/** Card 2: pick a category, then an optional start – end time */
export function CategoryTimeCard({
  category,
  start,
  end,
  startError,
  endError,
  onCategory,
  onStart,
  onEnd,
}: {
  category: Category;
  start: string;
  end: string;
  startError: string | null;
  endError: string | null;
  onCategory: (c: Category) => void;
  onStart: (v: string) => void;
  onEnd: (v: string) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Card index={1}>
      <FieldLabel text={t('f_category')} />
      <View style={styles.wrap}>
        {CATEGORIES.map((cat) => {
          const on = cat === category;
          return (
            <PressableScale
              key={cat}
              haptic
              onPress={() => onCategory(cat)}
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[styles.cat, { backgroundColor: on ? c.primary : c.background }]}>
              <View style={[styles.catDot, { backgroundColor: CategoryColors[cat] }]}>
                <Icon name={CATEGORY_ICON[cat]} size={12} color={c.onAccent} />
              </View>
              <AppText variant="label" color={on ? c.onPrimary : c.text}>
                {t(categoryLabel(cat))}
              </AppText>
            </PressableScale>
          );
        })}
      </View>

      <FieldLabel text={t('f_time')} top />
      <View style={styles.timeRow}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field
            value={start}
            onChangeText={onStart}
            placeholder={`${t('f_start')} 06:15`}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            autoCorrect={false}
          />
          <FieldError text={startError} />
        </View>
        <AppText muted style={{ marginTop: 14 }}>
          –
        </AppText>
        <View style={{ flex: 1, minWidth: 0 }}>
          <Field
            value={end}
            onChangeText={onEnd}
            placeholder={`${t('f_end')} 07:45`}
            keyboardType="numbers-and-punctuation"
            maxLength={5}
            autoCorrect={false}
          />
          <FieldError text={endError} />
        </View>
      </View>
      <AppText variant="caption" style={{ marginTop: 6 }}>
        {t('f_time_hint')}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  cat: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 6, paddingRight: 14, paddingVertical: 6, borderRadius: Radius.pill },
  catDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  timeRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
});
