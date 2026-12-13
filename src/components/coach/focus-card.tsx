import { AppText, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

/** Yellow card: the one thing to focus on next week. Hidden when empty */
export function FocusCard({ focus }: { focus: string }) {
  const c = useTheme();
  const { t } = useI18n();
  if (!focus) return null;
  return (
    <Card tone="accent">
      <AppText variant="label" color={c.onAccent}>
        {t('coach_focus')}
      </AppText>
      <AppText variant="heading" style={{ marginTop: Spacing.xs }}>
        {focus}
      </AppText>
    </Card>
  );
}
