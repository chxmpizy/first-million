import type { Milestone } from '@/data/roadmap';
import type { Figures } from '@/lib/figures';

/** How far a milestone is (0–1) and the current number it is measured against */
export function progressOf(m: Milestone, f: Figures, manualDone: boolean) {
  if (m.kind === 'manual') return { value: manualDone ? 1 : 0, current: 0 };
  const current = m.kind === 'biz' ? f.bizTotal : m.kind === 'nw' ? f.netWorth : f.bestMonth;
  return { value: Math.min(1, current / m.target), current };
}
