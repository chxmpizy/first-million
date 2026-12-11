import { STARTING_SAVINGS } from '@/data/roadmap';
import { toDay } from '@/lib/date';
import type { MoneyEntry } from '@/lib/queries';

export type Figures = {
  /** รายได้ธุรกิจสะสมทั้งหมด */
  bizTotal: number;
  /** ยอดเงินเก็บล่าสุด (จากบันทึก nw ล่าสุด) */
  netWorth: number;
  /** true ถ้ายังไม่เคยบันทึกยอดเงินเก็บ (ใช้ยอดเริ่มต้น) */
  netWorthIsDefault: boolean;
  /** รายได้รวม (ธุรกิจ + เงินเดือน) ของเดือนนี้ */
  thisMonth: number;
  /** รายได้รวมของเดือนที่ดีที่สุด */
  bestMonth: number;
};

export function computeFigures(entries: MoneyEntry[] = []): Figures {
  let bizTotal = 0;
  const months: Record<string, number> = {};
  let latestNw: MoneyEntry | undefined;

  for (const e of entries) {
    if (e.kind === 'nw') {
      if (!latestNw || e.day > latestNw.day) latestNw = e;
      continue;
    }
    if (e.kind === 'biz') bizTotal += e.amount;
    const m = e.day.slice(0, 7);
    months[m] = (months[m] ?? 0) + e.amount;
  }

  return {
    bizTotal,
    netWorth: latestNw?.amount ?? STARTING_SAVINGS,
    netWorthIsDefault: !latestNw,
    thisMonth: months[toDay().slice(0, 7)] ?? 0,
    bestMonth: Math.max(0, ...Object.values(months)),
  };
}
