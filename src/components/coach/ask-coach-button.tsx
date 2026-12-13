import { View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { COACH_WEEKLY_LIMIT } from '@/lib/queries';

/** "Get / New review" button with how many reviews are left this week */
export function AskCoachButton({
  hasReview,
  pending,
  left,
  nextAt,
  onPress,
}: {
  hasReview: boolean;
  pending: boolean;
  left: number;
  nextAt: Date | null;
  onPress: () => void;
}) {
  const { t, long } = useI18n();
  return (
    <View style={{ marginTop: Spacing.md, gap: Spacing.sm }}>
      <Button
        label={pending ? t('coach_thinking') : hasReview ? t('coach_new') : t('coach_get')}
        icon="sparkles"
        kind={hasReview ? 'secondary' : 'primary'}
        loading={pending}
        disabled={left === 0}
        onPress={onPress}
      />
      <AppText variant="caption" style={{ textAlign: 'center' }}>
        {left === 0 && nextAt
          ? t('coach_none_left', { date: long(nextAt) })
          : t('coach_left', { n: left, t: COACH_WEEKLY_LIMIT })}
      </AppText>
    </View>
  );
}
