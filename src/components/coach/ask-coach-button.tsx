import { View } from 'react-native';

import { AppText, Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import { FREE_MONTHLY } from '@shared/limits';

/**
 * "Get / New review" button. Free users see how many reviews are left this month;
 * Plus has no visible count (its daily cap is silent fair use).
 */
export function AskCoachButton({
  hasReview,
  pending,
  left,
  onPress,
}: {
  hasReview: boolean;
  pending: boolean;
  /** reviews left this month for Free, null for Plus */
  left: number | null;
  onPress: () => void;
}) {
  const { t } = useI18n();
  return (
    <View style={{ marginTop: Spacing.md, gap: Spacing.sm }}>
      <Button
        label={pending ? t('coach_thinking') : hasReview ? t('coach_new') : t('coach_get')}
        icon="sparkles"
        kind={hasReview ? 'secondary' : 'primary'}
        loading={pending}
        onPress={onPress}
      />
      {left !== null ? (
        <AppText variant="caption" style={{ textAlign: 'center' }}>
          {t('coach_left_month', { n: left, t: FREE_MONTHLY })}
        </AppText>
      ) : null}
    </View>
  );
}
