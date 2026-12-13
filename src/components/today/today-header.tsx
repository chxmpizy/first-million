import { StyleSheet, View } from 'react-native';

import { AppText, IconButton } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

function greetingKey(h: number): TKey {
  if (h < 11) return 'greet_morning';
  if (h < 17) return 'greet_afternoon';
  return 'greet_evening';
}

/** Top of Today: avatar letter, greeting by time of day, "+" button, big two-line headline */
export function TodayHeader({ initial, hour, onAdd }: { initial: string; hour: number; onAdd: () => void }) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <View style={{ marginBottom: Spacing.xl }}>
      <View style={styles.topRow}>
        <View style={[styles.avatar, { backgroundColor: c.accent }]}>
          <AppText variant="heading" color={c.onAccent}>
            {initial}
          </AppText>
        </View>
        <View style={{ flex: 1 }}>
          <AppText variant="caption">{t(greetingKey(hour))}</AppText>
          <AppText weight="medium">{t('tagline')}</AppText>
        </View>
        <IconButton icon="plus" label={t('add_task')} tone="primary" onPress={onAdd} />
      </View>
      <AppText variant="display" style={{ marginTop: Spacing.xl }}>
        {t('headline_1')}
        {'\n'}
        <AppText variant="display" muted>
          {t('headline_2')}
        </AppText>
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
});
