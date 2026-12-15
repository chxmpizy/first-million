import { tintAt } from '@/constants/theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { Footnote, PillOption } from './pill';
import { StepBody } from './step-body';

/** Shared body of the strengths and habits steps: a title and multi-select pills */
export function MultiPillStep<T extends string>({
  title,
  body,
  prefix,
  options,
  value,
  onChange,
}: {
  title: TKey;
  body: TKey;
  prefix: string;
  options: readonly T[];
  value: T[];
  onChange: (v: T[]) => void;
}) {
  const { t } = useI18n();
  return (
    <StepBody title={t(title)} body={t(body)}>
      {options.map((o, n) => {
        const on = value.includes(o);
        return (
          <PillOption
            key={o}
            multi
            tint={tintAt(n)}
            selected={on}
            label={t(`${prefix}${o}` as TKey)}
            onPress={() => onChange(on ? value.filter((x) => x !== o) : [...value, o])}
          />
        );
      })}
      <Footnote text={t('ob_footnote')} />
    </StepBody>
  );
}
