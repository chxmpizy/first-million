import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useUpdateSettings, type Settings } from '@/lib/queries';

// Monday first, Sunday (0) last
const DAYS = [1, 2, 3, 4, 5, 6, 0];

/** Settings card: the weekday of the weekly coach review (0 = Sunday) */
export function ReviewDaySetting({ settings }: { settings?: Settings }) {
  const c = useTheme();
  const { t, weekday } = useI18n();
  const save = useUpdateSettings();
  // show the tapped day straight away while it saves
  const value = save.isPending && save.variables?.reviewDay !== undefined ? save.variables.reviewDay : settings?.reviewDay ?? 0;

  return (
    <Card>
      <AppText weight="medium">{t('st_review_day')}</AppText>
      <AppText variant="caption" style={{ marginBottom: Spacing.md }}>
        {t('st_review_day_body')}
      </AppText>
      <View style={styles.days}>
        {DAYS.map((d) => {
          const on = d === value;
          return (
            <Pressable
              key={d}
              disabled={!settings}
              onPress={() =>
                d !== value && save.mutate({ reviewDay: d }, { onError: (e) => notify(t('save_failed'), e.message) })
              }
              accessibilityRole="radio"
              accessibilityState={{ selected: on }}
              style={[styles.day, { backgroundColor: on ? c.primary : c.background }]}>
              <AppText variant="caption" color={on ? c.onPrimary : c.text}>
                {weekday(new Date(2024, 0, 7 + d))}
              </AppText>
            </Pressable>
          );
        })}
      </View>
    </Card>
  );
}

const styles = StyleSheet.create({
  days: { flexDirection: 'row', justifyContent: 'space-between' },
  day: { minWidth: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
});
