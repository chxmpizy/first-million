import { AppText, Icon } from '@/components/ui';
import { DEFAULT_TASKS, PACKS, type Pack } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { useI18n, type TKey } from '@/lib/i18n';

import { PACK_STYLE } from './onboarding-config';
import { IconBadge, Option } from './option';
import { StepBody } from './step-body';

/** Step 4: pick ready-made task packs (morning, deep work, …) to start the to-do list */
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
  const c = useTheme();
  const { t } = useI18n();
  const packCount = DEFAULT_TASKS.filter((d) => packs.includes(d.pack)).length;
  return (
    <StepBody title={t('ob_packs_title')} body={taskCount ? t('ob_packs_existing', { n: taskCount }) : t('ob_packs_body')}>
      {PACKS.map((p) => {
        const on = packs.includes(p);
        const n = DEFAULT_TASKS.filter((d) => d.pack === p).length;
        return (
          <Option
            key={p}
            selected={on}
            multi
            onPress={() => onChange(on ? packs.filter((x) => x !== p) : [...packs, p])}
            title={t(`pack_${p}` as TKey)}
            sub={t(`pack_${p}_d` as TKey)}
            meta={t('pack_tasks', { n })}
            badge={
              <IconBadge color={PACK_STYLE[p].color}>
                <Icon name={PACK_STYLE[p].icon} size={18} color={c.onAccent} />
              </IconBadge>
            }
          />
        );
      })}
      <AppText muted style={{ textAlign: 'center' }}>
        {t('packs_total', { n: packCount })}
      </AppText>
    </StepBody>
  );
}
