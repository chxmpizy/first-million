import { Field, Icon } from '@/components/ui';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { REASONS } from './onboarding-config';
import { IconBadge, Option } from './option';
import { StepBody } from './step-body';

/** Step 5: why you want this (pick reasons + a free-text note) */
export function WhyStep({
  reasons,
  note,
  onReasons,
  onNote,
}: {
  reasons: string[];
  note: string;
  onReasons: (r: string[]) => void;
  onNote: (v: string) => void;
}) {
  const c = useTheme();
  const { t } = useI18n();
  return (
    <StepBody title={t('ob_why_title')} body={t('ob_why_body')}>
      {REASONS.map((r) => {
        const on = reasons.includes(r);
        return (
          <Option
            key={r}
            selected={on}
            multi
            onPress={() => onReasons(on ? reasons.filter((x) => x !== r) : [...reasons, r])}
            title={t(`why_${r}` as TKey)}
            badge={
              <IconBadge color={on ? c.accent : c.background}>
                <Icon name="heart" size={16} color={on ? c.onAccent : c.textSecondary} />
              </IconBadge>
            }
          />
        );
      })}
      <Field
        value={note}
        onChangeText={onNote}
        placeholder={t('why_note_ph')}
        multiline
        maxLength={300}
        style={{ minHeight: 90, paddingTop: 14, textAlignVertical: 'top', backgroundColor: c.surface }}
      />
    </StepBody>
  );
}
