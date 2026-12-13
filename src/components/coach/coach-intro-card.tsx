import { AppText, Card, Icon } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

/** Shown before the first review: what the coach does */
export function CoachIntroCard() {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <Card tone="accent">
      <Icon name="sparkles" size={26} color={c.onAccent} />
      <AppText style={{ marginTop: Spacing.md }}>{t('coach_intro')}</AppText>
    </Card>
  );
}
