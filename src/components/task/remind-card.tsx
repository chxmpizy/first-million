import { Platform, StyleSheet, Switch, View } from 'react-native';

import { AppText, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

/** Card 3: "Remind me" switch, plus a read-only line naming the goal the task belongs to */
export function RemindCard({
  remind,
  hasTime,
  goalTitle,
  onRemind,
}: {
  remind: boolean;
  hasTime: boolean;
  goalTitle: string | null;
  onRemind: (on: boolean) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Card index={2}>
      <View style={styles.row}>
        <View style={{ flex: 1, minWidth: 0 }}>
          <AppText variant="label">{t('f_remind')}</AppText>
          <AppText variant="caption" style={{ marginTop: 2 }}>
            {hasTime ? t('f_remind_hint') : t('f_remind_need_time')}
          </AppText>
        </View>
        <Switch
          value={remind && hasTime}
          disabled={!hasTime}
          onValueChange={onRemind}
          trackColor={{ true: c.primary, false: c.surfaceMuted }}
          thumbColor={Platform.OS === 'android' ? c.surface : undefined}
          accessibilityLabel={t('f_remind')}
        />
      </View>
      {goalTitle ? (
        <AppText variant="caption" muted style={{ marginTop: Spacing.md }}>
          {t('f_goal_line', { goal: goalTitle })}
        </AppText>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
