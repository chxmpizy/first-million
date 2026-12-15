import { router } from 'expo-router';
import { View } from 'react-native';

import { AppText, Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { parseDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import type { CoachLimitReason } from '@/lib/queries';
import { bangkokToday } from '@shared/profile';

/**
 * Shown instead of the ask button when the user is out of reviews.
 * Free: the date the monthly reviews reset and "Get Plus". Plus (fair-use cap): when the coach is back.
 */
export function CoachLimitCard({ reason, nextAt }: { reason: CoachLimitReason; nextAt: string }) {
  const { t, long } = useI18n();
  // limits reset at 00:00 Bangkok time: show that calendar date whatever the phone's time zone
  const date = long(parseDay(bangkokToday(new Date(nextAt))));
  if (reason === 'plus_daily') {
    return (
      <Card style={{ marginTop: Spacing.md }}>
        <AppText>{t('coach_limit_daily', { date })}</AppText>
      </Card>
    );
  }
  return (
    <Card style={{ marginTop: Spacing.md }}>
      <AppText variant="heading">{t('coach_limit_title')}</AppText>
      <AppText style={{ marginTop: Spacing.sm }}>{t('coach_limit_body', { date })}</AppText>
      <View style={{ marginTop: Spacing.lg }}>
        <Button label={t('coach_get_plus')} icon="sparkles" onPress={() => router.push('/paywall')} />
      </View>
    </Card>
  );
}
