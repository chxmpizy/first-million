import { Card, Field } from '@/components/ui';
import { useI18n } from '@/lib/i18n';

import { FieldError, FieldLabel } from './form-parts';

/** Card 1: title and note (details / steps) */
export function DetailsCard({
  title,
  note,
  titleError,
  autoFocus,
  onTitle,
  onNote,
}: {
  title: string;
  note: string;
  titleError: string | null;
  autoFocus: boolean;
  onTitle: (v: string) => void;
  onNote: (v: string) => void;
}) {
  const { t } = useI18n();
  return (
    <Card>
      <FieldLabel text={t('f_title')} />
      <Field value={title} onChangeText={onTitle} placeholder={t('f_title_ph')} maxLength={200} autoFocus={autoFocus} />
      <FieldError text={titleError} />

      <FieldLabel text={t('f_note')} top />
      <Field
        value={note}
        onChangeText={onNote}
        placeholder={t('f_note_ph')}
        multiline
        maxLength={2000}
        style={{ minHeight: 110, paddingTop: 14, textAlignVertical: 'top' }}
      />
    </Card>
  );
}

