import { tintAt } from '@/constants/theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { Footnote, PillOption } from './pill';
import { StepBody } from './step-body';

/**
 * A question with pill answers (focus, age range, income range).
 * Answer labels come from `${prefix}${option}` and, if present, details from `${prefix}${option}_d`.
 */
export function ChoiceStep({
  title,
  body,
  prefix,
  options,
  value,
  onChange,
  multi,
  withDetails,
}: {
  title: TKey;
  body: TKey;
  prefix: string;
  options: readonly string[];
  value: string[];
  onChange: (v: string[]) => void;
  multi?: boolean;
  /** show `<key>_d` under a picked answer */
  withDetails?: readonly string[];
}) {
  const { t } = useI18n();
  return (
    <StepBody title={t(title)} body={t(body)}>
      {options.map((o, n) => {
        const on = value.includes(o);
        return (
          <PillOption
            key={o}
            multi={multi}
            tint={tintAt(n)}
            selected={on}
            label={t(`${prefix}${o}` as TKey)}
            detail={withDetails?.includes(o) ? t(`${prefix}${o}_d` as TKey) : undefined}
            onPress={() => onChange(multi ? (on ? value.filter((x) => x !== o) : [...value, o]) : on ? [] : [o])}
          />
        );
      })}
      <Footnote text={t('ob_footnote')} />
    </StepBody>
  );
}
