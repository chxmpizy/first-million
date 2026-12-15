import { StyleSheet } from 'react-native';

import { Field } from '@/components/ui';
import { Spacing, tintAt } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { REASONS } from './onboarding-config';
import { PillOption } from './pill';
import { StepBody } from './step-body';

/** Why you want this (pick reasons + a free-text note) */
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
      {REASONS.map((r, n) => {
        const on = reasons.includes(r);
        return (
          <PillOption
            key={r}
            selected={on}
            multi
            tint={tintAt(n)}
            onPress={() => onReasons(on ? reasons.filter((x) => x !== r) : [...reasons, r])}
            label={t(`why_${r}` as TKey)}
          />
        );
      })}
      <Field
        value={note}
        onChangeText={onNote}
        placeholder={t('why_note_ph')}
        multiline
        maxLength={300}
        style={[styles.note, { backgroundColor: c.surface }]}
      />
    </StepBody>
  );
}

const styles = StyleSheet.create({
  note: { minHeight: 90, paddingTop: 16, paddingHorizontal: Spacing.xl, borderRadius: 26, textAlignVertical: 'top', marginTop: Spacing.sm },
});
