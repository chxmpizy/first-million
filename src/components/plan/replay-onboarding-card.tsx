import { router } from 'expo-router';

import { AppText, Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';
import type { Settings } from '@/lib/queries';

/** Settings card: run the onboarding again (disabled until the DB migration is applied) */
export function ReplayOnboardingCard({ settings }: { settings?: Settings }) {
  const { t } = useI18n();
  const blocked = !!settings && !settings.hasOnboardingColumns;
  return (
    <Card>
      <AppText weight="medium">{t('replay')}</AppText>
      <AppText variant="caption" style={{ marginBottom: Spacing.md }}>
        {blocked ? t('need_migration') : t('replay_body')}
      </AppText>
      <Button
        label={t('replay')}
        kind="secondary"
        icon="arrowRight"
        disabled={blocked}
        onPress={() => router.push({ pathname: '/onboarding', params: { replay: '1' } })}
      />
    </Card>
  );
}
