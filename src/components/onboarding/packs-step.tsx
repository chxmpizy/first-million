import { AppText } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { DEFAULT_TASKS, PACKS, type Pack } from '@/data/default-tasks';
import { useI18n, type TKey } from '@/lib/i18n';

import { PillOption } from './pill';
import { StepBody } from './step-body';

/** Pick ready-made task packs (morning, deep work, …) to start the to-do list */
export function PacksStep({
  packs,
  taskCount,
  onChange,
}: {
  packs: Pack[];
  /** tasks the user already has */
  taskCount: number;
  onChange: (packs: Pack[]) => void;
}) {
  const { t } = useI18n();
  const packCount = DEFAULT_TASKS.filter((d) => packs.includes(d.pack)).length;
  return (
    <StepBody title={t('ob_packs_title')} body={taskCount ? t('ob_packs_existing', { n: taskCount }) : t('ob_packs_body')}>
      {PACKS.map((p) => {
        const on = packs.includes(p);
        const n = DEFAULT_TASKS.filter((d) => d.pack === p).length;
        return (
          <PillOption
            key={p}
            selected={on}
            multi
            onPress={() => onChange(on ? packs.filter((x) => x !== p) : [...packs, p])}
            label={t(`pack_${p}` as TKey)}
            detail={t(`pack_${p}_d` as TKey)}
            meta={t('pack_tasks', { n })}
          />
        );
      })}
      <AppText variant="caption" style={{ textAlign: 'center', marginTop: Spacing.md }}>
        {t('packs_total', { n: packCount })}
      </AppText>
    </StepBody>
  );
}
