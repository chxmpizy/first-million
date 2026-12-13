import { AppText, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useI18n } from '@/lib/i18n';

/** Yellow tip card: how to split each income */
export function SplitTipCard() {
  const { t } = useI18n();
  return (
    <Card tone="accent" index={2}>
      <AppText weight="semibold" style={{ marginBottom: Spacing.xs }}>
        {t('split_title')}
      </AppText>
      <AppText muted>{t('split_body')}</AppText>
    </Card>
  );
}
