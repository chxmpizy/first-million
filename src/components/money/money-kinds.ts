import type { IconName } from '@/components/ui';
import type { TKey } from '@/lib/i18n';
import type { MoneyKind } from '@/lib/queries';

/** The 3 kinds of money entry: business income, job income, savings (net worth) */
export const KINDS: { value: MoneyKind; label: TKey; icon: IconName }[] = [
  { value: 'biz', label: 'kind_biz', icon: 'chart' },
  { value: 'job', label: 'kind_job', icon: 'money' },
  { value: 'nw', label: 'kind_nw', icon: 'wallet' },
];

export const kindOf = (k: MoneyKind) => KINDS.find((x) => x.value === k) ?? KINDS[0];
