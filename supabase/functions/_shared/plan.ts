/**
 * Draft plans: the shape the AI (or the playbook fallback) produces and save_plan() stores.
 * validatePlan is the gate in front of save_plan; fallbackPlan always passes it.
 *
 * Imports only its siblings, with `.ts` extensions so Deno can load it.
 */
import { busySlots, freeSlots, onGrid, taskSlots, toMin, wakingSlots, type Block, type HHMM } from './slots.ts';
import type { Category, Habit, Playbook, Skill, TaskTemplate, Text } from './playbooks.ts';

export type PlanProfile = {
  lang: 'en' | 'th';
  role: string | null;
  ageRange: string | null;
  monthlyIncome: number | null;
  balance: number | null;
  moneyGoal: number;
  goalDate: string;
  wake: HHMM;
  bed: HHMM;
  workBlocks: Block[];
  skills: Skill[];
  badHabits: Habit[];
};

export type DraftTask = {
  title: string;
  note: string;
  category: Category;
  days: number[];
  start: HHMM;
  end: HHMM;
  goalSeq: number | null;
  remind: boolean;
};
export type DraftGoal = { seq: number; title: string; target: number };
export type DraftPeriod = {
  seq: number;
  title: string;
  start: string;
  end: string;
  moneyTarget: number | null;
  goals: DraftGoal[];
  tasks: DraftTask[];
};
export type DraftPlan = { periods: DraftPeriod[]; source?: 'ai' | 'playbook' };
export type PlanCheck = { ok: true; plan: DraftPlan } | { ok: false; errors: string[] };

const CATEGORIES: Category[] = ['deep', 'client', 'work', 'study', 'health', 'life'];
const MAX_PERIODS = 12;
const MAX_GOALS = 6;
const MAX_TITLE = 200;
const MAX_NOTE = 2000;
const LOAD_SHARE = 0.6;
const SLOT_MIN = 30;
const TIME_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

// ---------------------------------------------------------------- dates (YYYY-MM-DD, UTC maths)

function dayNum(d: string): number {
  return Math.round(Date.parse(`${d}T00:00:00Z`) / 86_400_000);
}

function fromDayNum(n: number): string {
  return new Date(n * 86_400_000).toISOString().slice(0, 10);
}

function isDate(d: unknown): d is string {
  return typeof d === 'string' && DATE_RE.test(d) && fromDayNum(dayNum(d)) === d;
}

/** Load cap for a weekday: at most 60% of the free slots */
function loadCap(p: PlanProfile, weekday: number): number {
  return Math.floor(freeSlots(p.wake, p.bed, p.workBlocks, weekday).length * LOAD_SHARE);
}

// ---------------------------------------------------------------- validatePlan

const isObj = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v);
const isInt = (v: unknown): v is number => typeof v === 'number' && Number.isInteger(v);
const isTitle = (v: unknown) => typeof v === 'string' && v.trim().length >= 1 && v.length <= MAX_TITLE;

export function validatePlan(raw: unknown, p: PlanProfile, today: string): PlanCheck {
  const errors: string[] = [];
  const err = (m: string) => errors.push(m);

  if (!isObj(raw) || !Array.isArray(raw.periods)) return { ok: false, errors: ['plan: periods must be an array'] };
  if (raw.source !== undefined && raw.source !== 'ai' && raw.source !== 'playbook') err('plan: bad source');
  const periods = raw.periods as unknown[];
  if (periods.length < 1 || periods.length > MAX_PERIODS) err(`plan: needs 1–${MAX_PERIODS} periods`);

  const waking = new Set(wakingSlots(p.wake, p.bed));
  const busy = Array.from({ length: 7 }, (_, wd) => busySlots(p.workBlocks, wd));
  const caps = Array.from({ length: 7 }, (_, wd) => loadCap(p, wd));
  const periodSeqs = new Set<number>();
  let prevEnd: string | null = null;

  periods.forEach((rp, pi) => {
    const at = `period ${pi + 1}`;
    if (!isObj(rp)) return err(`${at}: not an object`);

    if (!isInt(rp.seq)) err(`${at}: seq must be an integer`);
    else if (periodSeqs.has(rp.seq)) err(`${at}: duplicate seq ${rp.seq}`);
    else periodSeqs.add(rp.seq);
    if (!isTitle(rp.title)) err(`${at}: title must be 1–${MAX_TITLE} characters`);
    if (rp.moneyTarget !== null && !(typeof rp.moneyTarget === 'number' && Number.isFinite(rp.moneyTarget) && rp.moneyTarget >= 0)) {
      err(`${at}: moneyTarget must be a number ≥ 0 or null`);
    }

    // Dates: contiguous from today to the goal date
    if (!isDate(rp.start) || !isDate(rp.end)) {
      err(`${at}: start and end must be YYYY-MM-DD dates`);
      prevEnd = null;
    } else {
      if (dayNum(rp.end) < dayNum(rp.start)) err(`${at}: ends before it starts`);
      if (pi === 0 && rp.start !== today) err(`${at}: must start today (${today})`);
      if (pi > 0 && prevEnd !== null && dayNum(rp.start) !== dayNum(prevEnd) + 1) {
        err(`${at}: must start the day after the previous period ends`);
      }
      if (pi === periods.length - 1 && rp.end !== p.goalDate) err(`${at}: last period must end on ${p.goalDate}`);
      prevEnd = rp.end;
    }

    // Goals
    const goalSeqs = new Set<number>();
    if (!Array.isArray(rp.goals) || rp.goals.length < 1 || rp.goals.length > MAX_GOALS) {
      err(`${at}: needs 1–${MAX_GOALS} goals`);
    } else {
      rp.goals.forEach((g: unknown, gi: number) => {
        const gat = `${at} goal ${gi + 1}`;
        if (!isObj(g)) return err(`${gat}: not an object`);
        if (!isInt(g.seq)) err(`${gat}: seq must be an integer`);
        else if (goalSeqs.has(g.seq)) err(`${gat}: duplicate seq ${g.seq}`);
        else goalSeqs.add(g.seq);
        if (!isTitle(g.title)) err(`${gat}: title must be 1–${MAX_TITLE} characters`);
        if (!isInt(g.target) || g.target < 1) err(`${gat}: target must be an integer ≥ 1`);
      });
    }

    // Tasks
    if (!Array.isArray(rp.tasks)) return err(`${at}: tasks must be an array`);
    const taken = Array.from({ length: 7 }, () => new Set<number>());
    const used = Array(7).fill(0) as number[];
    rp.tasks.forEach((t: unknown, ti: number) => {
      const tat = `${at} task ${ti + 1}`;
      if (!isObj(t)) return err(`${tat}: not an object`);
      if (!isTitle(t.title)) err(`${tat}: title must be 1–${MAX_TITLE} characters`);
      if (typeof t.note !== 'string' || t.note.length > MAX_NOTE) err(`${tat}: note must be ≤ ${MAX_NOTE} characters`);
      if (!CATEGORIES.includes(t.category as Category)) err(`${tat}: bad category`);
      if (typeof t.remind !== 'boolean') err(`${tat}: remind must be true or false`);
      if (t.goalSeq !== null && !(isInt(t.goalSeq) && goalSeqs.has(t.goalSeq))) {
        err(`${tat}: goalSeq must be null or a goal in this period`);
      }

      const days = t.days;
      const daysOk =
        Array.isArray(days) &&
        days.length >= 1 &&
        days.every((d) => isInt(d) && d >= 0 && d <= 6) &&
        new Set(days).size === days.length;
      if (!daysOk) err(`${tat}: days must be distinct weekdays 0–6, at least one`);

      if (typeof t.start !== 'string' || typeof t.end !== 'string' || !TIME_RE.test(t.start) || !TIME_RE.test(t.end)) {
        return err(`${tat}: start and end must be HH:MM`);
      }
      if (!onGrid(t.start) || !onGrid(t.end)) return err(`${tat}: times must be on :00 or :30`);
      if (toMin(t.end) <= toMin(t.start)) return err(`${tat}: end must be after start`);
      const slots = taskSlots(t.start, t.end);
      if (slots.some((s) => !waking.has(s))) err(`${tat}: outside waking hours`);
      if (!daysOk) return;

      for (const wd of days as number[]) {
        if (slots.some((s) => busy[wd].has(s))) err(`${tat}: overlaps a work block on day ${wd}`);
        if (slots.some((s) => taken[wd].has(s))) err(`${tat}: overlaps another task on day ${wd}`);
        for (const s of slots) taken[wd].add(s);
        used[wd] += slots.length;
      }
    });
    used.forEach((n, wd) => {
      if (n > caps[wd]) err(`${at}: day ${wd} uses ${n} slots, more than the cap of ${caps[wd]}`);
    });
  });

  return errors.length ? { ok: false, errors } : { ok: true, plan: raw as DraftPlan };
}

// ---------------------------------------------------------------- fallbackPlan

/** Period lengths in days that cover exactly `window` days (see brief: stretch, or scale and drop) */
function fitLengths(templateDays: number[], window: number): number[] {
  const total = templateDays.reduce((a, b) => a + b, 0);
  let lens: number[];
  if (total <= window) {
    lens = [...templateDays];
  } else {
    const f = window / total;
    const scaled = templateDays.map((d) => Math.min(window, Math.max(7, Math.round(d * f))));
    lens = [];
    let sum = 0;
    for (const len of scaled) {
      if (sum + len > window) break;
      lens.push(len);
      sum += len;
    }
  }
  const sum = lens.reduce((a, b) => a + b, 0);
  lens[lens.length - 1] += window - sum;
  return lens;
}

const pick = (t: Text, lang: PlanProfile['lang']) => t[lang] || t.en;

type DayState = { order: number[]; taken: Set<number>; used: number; cap: number };

/**
 * Earliest run of `n` free slots in waking order that doesn't cross 24:00
 * (a stored task needs start < end as HH:MM, so it may not wrap or end at 24:00).
 */
function findRun(day: DayState, busy: Set<number>, n: number): number | null {
  const { order } = day;
  for (let i = 0; i + n <= order.length; i++) {
    let ok = true;
    for (let k = 0; k < n; k++) {
      const s = order[i + k];
      if (busy.has(s) || day.taken.has(s) || (k > 0 && s !== order[i + k - 1] + 1)) {
        ok = false;
        break;
      }
    }
    if (ok && order[i + n - 1] + 1 < 48) return order[i];
  }
  return null;
}

function hhmm(slot: number): HHMM {
  const m = slot * SLOT_MIN;
  return `${String(Math.floor(m / 60)).padStart(2, '0')}:${String(m % 60).padStart(2, '0')}`;
}

export function fallbackPlan(p: PlanProfile, pb: Playbook, today: string): DraftPlan {
  const templates = pb.periods.slice(0, MAX_PERIODS);
  const window = Math.max(1, dayNum(p.goalDate) - dayNum(today) + 1);
  const lens = fitLengths(
    templates.map((t) => t.days),
    window,
  );
  const waking = wakingSlots(p.wake, p.bed);
  const busy = Array.from({ length: 7 }, (_, wd) => busySlots(p.workBlocks, wd));
  const extras: TaskTemplate[] = [...p.badHabits.flatMap((h) => pb.guardrails[h] ?? []), ...pb.routines];

  let startDay = dayNum(today);
  const periods: DraftPeriod[] = lens.map((len, i) => {
    const tpl = templates[i];
    const goals: DraftGoal[] = tpl.goals.slice(0, MAX_GOALS).map((g, gi) => ({
      seq: gi + 1,
      title: pick(g.title, p.lang).slice(0, MAX_TITLE),
      target: Math.max(1, Math.round(g.target)),
    }));

    const days: DayState[] = Array.from({ length: 7 }, (_, wd) => ({
      order: waking,
      taken: new Set<number>(),
      used: 0,
      cap: loadCap(p, wd),
    }));
    const tasks: DraftTask[] = [];
    const firstPos: { pos: number; task: DraftTask }[] = Array(7).fill(null);
    const items: (TaskTemplate & { goal: number | null })[] = [
      ...tpl.tasks,
      ...extras.map((t) => ({ ...t, goal: null })),
    ];

    for (const it of items) {
      const n = it.minutes / SLOT_MIN;
      // Weekday -> chosen start slot; days with the same start become one task
      const byStart = new Map<number, number[]>();
      for (const wd of [...new Set(it.days)].filter((d) => d >= 0 && d <= 6).sort()) {
        const day = days[wd];
        if (day.used + n > day.cap) continue;
        const start = findRun(day, busy[wd], n);
        if (start === null) continue;
        for (let k = 0; k < n; k++) day.taken.add(start + k);
        day.used += n;
        byStart.set(start, [...(byStart.get(start) ?? []), wd]);
      }
      const goalSeq = it.goal !== null && it.goal >= 0 && it.goal < goals.length ? it.goal + 1 : null;
      for (const [start, wds] of byStart) {
        const t: DraftTask = {
          title: pick(it.title, p.lang).slice(0, MAX_TITLE),
          note: pick(it.note, p.lang).slice(0, MAX_NOTE),
          category: it.category,
          days: wds,
          start: hhmm(start),
          end: hhmm(start + n),
          goalSeq,
          remind: false,
        };
        tasks.push(t);
        const pos = waking.indexOf(start);
        for (const wd of wds) {
          if (!firstPos[wd] || pos < firstPos[wd].pos) firstPos[wd] = { pos, task: t };
        }
      }
    }
    for (const f of firstPos) if (f) f.task.remind = true;

    const period: DraftPeriod = {
      seq: i + 1,
      title: pick(tpl.title, p.lang).slice(0, MAX_TITLE),
      start: fromDayNum(startDay),
      end: i === lens.length - 1 ? p.goalDate : fromDayNum(startDay + len - 1),
      moneyTarget: Math.round(tpl.moneyShare * p.moneyGoal),
      goals,
      tasks,
    };
    startDay += len;
    return period;
  });

  return { periods, source: 'playbook' };
}

// ---------------------------------------------------------------- planJsonSchema

/**
 * JSON schema for Claude's structured output; mirrors DraftPlan (without `source`, which the server sets).
 * Kept to what structured outputs accept: nullables are `anyOf` (no type arrays), and limits such as
 * lengths, counts and the HH:MM grid live in descriptions only. validatePlan re-checks all of them.
 */
export const planJsonSchema = {
  type: 'object',
  additionalProperties: false,
  required: ['periods'],
  properties: {
    periods: {
      type: 'array',
      description: `1–${MAX_PERIODS} contiguous periods: the first starts today, each starts the day after the previous ends, the last ends on the goal date`,
      items: {
        type: 'object',
        additionalProperties: false,
        required: ['seq', 'title', 'start', 'end', 'moneyTarget', 'goals', 'tasks'],
        properties: {
          seq: { type: 'integer', description: '1, 2, 3… in order' },
          title: { type: 'string', description: `1–${MAX_TITLE} characters` },
          start: { type: 'string', format: 'date', description: 'YYYY-MM-DD' },
          end: { type: 'string', format: 'date', description: 'YYYY-MM-DD' },
          moneyTarget: {
            anyOf: [{ type: 'number' }, { type: 'null' }],
            description: 'Money to earn in this period, or null',
          },
          goals: {
            type: 'array',
            description: `1–${MAX_GOALS} goals`,
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['seq', 'title', 'target'],
              properties: {
                seq: { type: 'integer', description: 'Unique within the period: 1, 2, 3…' },
                title: { type: 'string', description: `1–${MAX_TITLE} characters` },
                target: { type: 'integer', description: 'A count, at least 1' },
              },
            },
          },
          tasks: {
            type: 'array',
            items: {
              type: 'object',
              additionalProperties: false,
              required: ['title', 'note', 'category', 'days', 'start', 'end', 'goalSeq', 'remind'],
              properties: {
                title: { type: 'string', description: `1–${MAX_TITLE} characters` },
                note: { type: 'string', description: `At most ${MAX_NOTE} characters` },
                category: { type: 'string', enum: CATEGORIES },
                days: {
                  type: 'array',
                  description: 'Distinct weekdays, 0 = Sunday … 6 = Saturday; at least one',
                  items: { type: 'integer', enum: [0, 1, 2, 3, 4, 5, 6] },
                },
                start: { type: 'string', description: 'HH:MM (24-hour) on :00 or :30, e.g. 18:30' },
                end: {
                  type: 'string',
                  description: 'HH:MM (24-hour) on :00 or :30, later than start on the same clock day',
                },
                goalSeq: {
                  anyOf: [{ type: 'integer' }, { type: 'null' }],
                  description: 'seq of a goal in this period, or null',
                },
                remind: { type: 'boolean' },
              },
            },
          },
        },
      },
    },
  },
} as const;
