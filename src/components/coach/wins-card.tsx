import { StyleSheet, View } from 'react-native';

import { AppText, Card, Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

/** "What went well" list with check marks. Hidden when empty */
export function WinsCard({ wins }: { wins: string[] }) {
  const c = useTheme();
  const { t } = useI18n();
  if (!wins.length) return null;
  return (
    <Card>
      <AppText variant="label" muted>
        {t('coach_wins')}
      </AppText>
      {wins.map((w, i) => (
        <View key={i} style={[styles.row, { marginTop: Spacing.sm, alignItems: 'flex-start' }]}>
          <Icon name="check" size={16} color={c.success} />
          <AppText style={{ flex: 1 }}>{w}</AppText>
        </View>
      ))}
    </Card>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
});
