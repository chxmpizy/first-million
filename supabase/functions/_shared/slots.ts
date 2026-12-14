// 48-slot day maths (30-minute slots). Pure TS, no imports: shared by the app
// (via the @shared/* alias) and the Deno Edge Functions.

export type HHMM = string;
export type Block = {
  days: number[];
  start: HHMM;
  end: HHMM;
  kind: 'work' | 'study';
};

export const SLOTS_PER_DAY = 48;
const SLOT_MIN = 30;
const DAY_MIN = 1440;

export function toMin(t: HHMM): number {
  const [h, m] = t.split(':');
  return Number(h) * 60 + Number(m);
}

export function fromMin(m: number): HHMM {
  const x = ((Math.round(m) % DAY_MIN) + DAY_MIN) % DAY_MIN;
  const h = Math.floor(x / 60);
  const mm = x % 60;
  return `${String(h).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function onGrid(t: HHMM): boolean {
  return toMin(t) % SLOT_MIN === 0;
}

// Slots from floor(start) to ceil(end); wraps past 00:00 when end <= start
// (equal start and end is a full day; only wakingSlots relies on that).
function slotRange(start: HHMM, end: HHMM): number[] {
  const first = Math.floor(toMin(start) / SLOT_MIN);
  let last = Math.ceil(toMin(end) / SLOT_MIN);
  if (last <= first) last += SLOTS_PER_DAY;
  const out: number[] = [];
  for (let i = first; i < last; i++) out.push(i % SLOTS_PER_DAY);
  return out;
}

export function wakingSlots(wake: HHMM, bed: HHMM): number[] {
  return slotRange(wake, bed);
}

export function busySlots(blocks: Block[], weekday: number): Set<number> {
  const out = new Set<number>();
  for (const b of blocks) {
    if (!b.days.includes(weekday)) continue;
    if (toMin(b.start) === toMin(b.end)) continue;
    for (const s of slotRange(b.start, b.end)) out.add(s);
  }
  return out;
}

export function taskSlots(start: HHMM, end: HHMM): number[] {
  if (toMin(start) === toMin(end)) return [];
  return slotRange(start, end);
}

export function freeSlots(
  wake: HHMM,
  bed: HHMM,
  blocks: Block[],
  weekday: number,
  taken: Set<number> = new Set(),
): number[] {
  const busy = busySlots(blocks, weekday);
  return wakingSlots(wake, bed).filter((s) => !busy.has(s) && !taken.has(s));
}

export type DaySlot = {
  index: number;
  time: HHMM;
  kind: 'busy' | 'planned' | 'free';
  taskId: string | null;
};

export function buildDay(a: {
  wake: HHMM;
  bed: HHMM;
  blocks: Block[];
  weekday: number;
  tasks: { id: string; start_time: string | null; end_time: string | null }[];
}): DaySlot[] {
  const busy = busySlots(a.blocks, a.weekday);
  const planned = new Map<number, string>();
  for (const t of a.tasks) {
    if (!t.start_time || !t.end_time) continue;
    for (const s of taskSlots(t.start_time, t.end_time)) {
      if (!planned.has(s)) planned.set(s, t.id);
    }
  }
  return wakingSlots(a.wake, a.bed).map((index) => {
    const taskId = planned.get(index) ?? null;
    const kind: DaySlot['kind'] = taskId
      ? 'planned'
      : busy.has(index)
        ? 'busy'
        : 'free';
    return { index, time: fromMin(index * SLOT_MIN), kind, taskId };
  });
}

export function slotIndexAt(d: Date): number {
  return Math.floor((d.getHours() * 60 + d.getMinutes()) / SLOT_MIN);
}
