import { AppText, Card, Field } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';

import { StepBody } from './step-body';

/** Step 3: how much you have saved right now (optional) */
export function SavingsStep({
  value,
  valid,
  same,
  onChange,
}: {
  value: string;
  valid: boolean;
  /** the typed amount equals what is already saved */
  same: boolean;
  onChange: (v: string) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <StepBody title={t('ob_savings_title')} body={t('ob_savings_body')}>
      <Card>
        <Field
          value={value}
          onChangeText={onChange}
          placeholder="฿ 8,000"
          keyboardType="decimal-pad"
          style={{ fontSize: 28, minHeight: 70 }}
        />
        {!valid ? (
          <AppText variant="caption" color={c.danger} style={{ marginTop: 6 }}>
            {t('err_amount')}
          </AppText>
        ) : same ? (
          <AppText variant="caption" style={{ marginTop: 6 }}>
            {t('ob_savings_same')}
          </AppText>
        ) : null}
      </Card>
    </StepBody>
  );
}
