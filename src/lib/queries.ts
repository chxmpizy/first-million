import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import type { Lang } from '@/lib/i18n';
import { addDays, toDay } from '@/lib/date';
import { entitlementKey, usePlus } from '@/lib/purchases';
import { supabase } from '@/lib/supabase';
import type { Task, TaskInput } from '@/lib/tasks';
import type { PlanChange } from '@shared/changes';
import { coachAllowance, PLUS_DAILY, type Allowance } from '@shared/limits';
import type { Habit, Skill } from '@shared/playbooks';
import type { Block, HHMM } from '@shared/slots';

export type MoneyKind = 'biz' | 'job' | 'nw';
export type MoneyEntry = { id: string; day: string; kind: MoneyKind; amount: number; note: string };
export type NewMoneyEntry = Omit<MoneyEntry, 'id'>;

const keys = {
  checks: ['checks'] as const,
  habits: (since: string) => ['habits', since] as const,
  money: ['money'] as const,
  settings: ['settings'] as const,
  tasks: ['tasks'] as const,
};

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

/* ---------- งานที่ติ๊ก (สัปดาห์ + เป้าย่อย) ---------- */

export function useChecks() {
  return useQuery({
    queryKey: keys.checks,
    queryFn: async () => {
      const rows = unwrap(await supabase.from('checks').select('item_id, done')) as
        { item_id: string; done: boolean }[];
      const map: Record<string, boolean> = {};
      for (const r of rows) if (r.done) map[r.item_id] = true;
      return map;
    },
  });
}

export function useToggleCheck() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, done }: { id: string; done: boolean }) => {
      unwrap(
        await supabase
          .from('checks')
          .upsert({ item_id: id, done, updated_at: new Date().toISOString() }, { onConflict: 'user_id,item_id' }),
      );
    },
    onMutate: async ({ id, done }) => {
      await qc.cancelQueries({ queryKey: keys.checks });
      const prev = qc.getQueryData<Record<string, boolean>>(keys.checks);
      qc.setQueryData<Record<string, boolean>>(keys.checks, (old) => {
        const next = { ...old };
        if (done) next[id] = true;
        else delete next[id];
        return next;
      });
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(keys.checks, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.checks }),
  });
}

/* ---------- กิจวัตรรายวัน ---------- */

/** คืนค่า Set ของ "YYYY-MM-DD_habitId" ตั้งแต่วัน since */
export function useHabitLogs(since: string) {
  return useQuery({
    queryKey: keys.habits(since),
    queryFn: async () => {
      const rows = unwrap(
        await supabase.from('habit_logs').select('day, habit_id').gte('day', since),
      ) as { day: string; habit_id: string }[];
      return new Set(rows.map((r) => `${r.day}_${r.habit_id}`));
    },
  });
}

export function useToggleHabit(since: string) {
  const qc = useQueryClient();
  const key = keys.habits(since);
  return useMutation({
    mutationFn: async ({ day, habitId, done }: { day: string; habitId: string; done: boolean }) => {
      if (done) {
        unwrap(
          await supabase
            .from('habit_logs')
            .upsert({ day, habit_id: habitId }, { onConflict: 'user_id,day,habit_id', ignoreDuplicates: true }),
        );
      } else {
        unwrap(await supabase.from('habit_logs').delete().eq('day', day).eq('habit_id', habitId));
      }
    },
    onMutate: async ({ day, habitId, done }) => {
      await qc.cancelQueries({ queryKey: key });
      const prev = qc.getQueryData<Set<string>>(key);
      const next = new Set(prev);
      if (done) next.add(`${day}_${habitId}`);
      else next.delete(`${day}_${habitId}`);
      qc.setQueryData(key, next);
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(key, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: ['habits'] }),
  });
}

/* ---------- สมุดบันทึกเงิน ---------- */

export function useMoney() {
  return useQuery({
    queryKey: keys.money,
    queryFn: async () => {
      const rows = unwrap(
        await supabase
          .from('money_entries')
          .select('id, day, kind, amount, note')
          .order('day', { ascending: false })
          .order('created_at', { ascending: false }),
      ) as { id: string; day: string; kind: MoneyKind; amount: number | string; note: string }[];
      return rows.map((r): MoneyEntry => ({ ...r, amount: Number(r.amount) || 0 }));
    },
  });
}

export function useAddMoney() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (entry: NewMoneyEntry) => {
      unwrap(await supabase.from('money_entries').insert(entry));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.money }),
  });
}

export function useDeleteMoney() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('money_entries').delete().eq('id', id));
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: keys.money });
      const prev = qc.getQueryData<MoneyEntry[]>(keys.money);
      qc.setQueryData<MoneyEntry[]>(keys.money, (old) => old?.filter((e) => e.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(keys.money, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.money }),
  });
}

/* ---------- ตั้งค่า ---------- */

export type Role = 'student' | 'employee' | 'freelancer' | 'owner' | 'other';

export type Settings = {
  deadline: string;
  tasksSeeded: boolean;
  /** false until the first-run setup is finished (also false if migration 0003 has not been run) */
  onboarded: boolean;
  /** true when the onboarding columns exist in the database */
  hasOnboardingColumns: boolean;
  birthday: string | null;
  targetAge: number;
  whyReasons: string[];
  whyNote: string;
  displayName: string;
  role: Role | null;
  ageRange: string | null;
  wake: HHMM;
  bed: HHMM;
  workBlocks: Block[];
  skills: Skill[];
  badHabits: Habit[];
  monthlyIncome: number | null;
  moneyGoal: number;
  goalDate: string | null;
  playbookId: string | null;
  planGeneratedAt: string | null;
  consentVersion: string | null;
  consentedAt: string | null;
  /** 0 = Sunday */
  reviewDay: number;
};

const ROLES: Role[] = ['student', 'employee', 'freelancer', 'owner', 'other'];
const SKILLS: Skill[] = ['ai', 'coding', 'content', 'writing', 'design', 'sales', 'other'];
const HABITS: Habit[] = ['dopamine', 'distraction', 'excuses', 'procrastination', 'lazy', 'confidence'];
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

function str(v: unknown, fallback: string): string {
  return typeof v === 'string' && v ? v : fallback;
}
function hhmm(v: unknown, fallback: HHMM): HHMM {
  return typeof v === 'string' && HHMM_RE.test(v) ? v : fallback;
}
/** Postgres numeric arrives as a string through PostgREST */
function num(v: unknown): number | null {
  if (v === null || v === undefined || v === '') return null;
  const n = Number(v);
  return Number.isFinite(n) ? n : null;
}
function pick<T extends string>(v: unknown, allowed: readonly T[]): T[] {
  return Array.isArray(v) ? v.filter((x): x is T => typeof x === 'string' && (allowed as readonly string[]).includes(x)) : [];
}
function cleanBlocks(v: unknown): Block[] {
  if (!Array.isArray(v)) return [];
  const out: Block[] = [];
  for (const b of v) {
    if (!b || typeof b !== 'object') continue;
    const { days, start, end, kind } = b as Record<string, unknown>;
    if (
      !Array.isArray(days) ||
      !days.every((d) => Number.isInteger(d) && (d as number) >= 0 && (d as number) <= 6) ||
      typeof start !== 'string' ||
      !HHMM_RE.test(start) ||
      typeof end !== 'string' ||
      !HHMM_RE.test(end) ||
      (kind !== 'work' && kind !== 'study')
    ) {
      continue;
    }
    out.push({ days: days as number[], start, end, kind });
  }
  return out;
}

/** Pure: turns a (possibly partial / untrusted) settings row into Settings */
export function rowToSettings(row: Record<string, unknown> | null): Settings {
  const review = num(row?.review_day);
  return {
    deadline: (row?.goal_date as string) ?? (row?.deadline as string) ?? toDay(addDays(new Date(), 730)),
    tasksSeeded: Boolean(row?.tasks_seeded),
    onboarded: Boolean(row?.onboarded),
    hasOnboardingColumns: row ? 'onboarded' in row : true,
    birthday: (row?.birthday as string | null) ?? null,
    targetAge: Number(row?.target_age ?? 30),
    whyReasons: (row?.why_reasons as string[]) ?? [],
    whyNote: (row?.why_note as string) ?? '',
    displayName: str(row?.display_name, ''),
    role: ROLES.find((r) => r === row?.role) ?? null,
    ageRange: typeof row?.age_range === 'string' ? row.age_range : null,
    wake: hhmm(row?.wake_time, '07:00'),
    bed: hhmm(row?.bed_time, '23:00'),
    workBlocks: cleanBlocks(row?.work_blocks),
    skills: pick(row?.skills, SKILLS),
    badHabits: pick(row?.bad_habits, HABITS),
    monthlyIncome: num(row?.monthly_income),
    moneyGoal: num(row?.money_goal) ?? 1000000,
    goalDate: typeof row?.goal_date === 'string' ? row.goal_date : null,
    playbookId: typeof row?.playbook_id === 'string' ? row.playbook_id : null,
    planGeneratedAt: typeof row?.plan_generated_at === 'string' ? row.plan_generated_at : null,
    consentVersion: typeof row?.consent_version === 'string' ? row.consent_version : null,
    consentedAt: typeof row?.consented_at === 'string' ? row.consented_at : null,
    reviewDay: review !== null && Number.isInteger(review) && review >= 0 && review <= 6 ? review : 0,
  };
}

export function useSettings(enabled = true) {
  return useQuery({
    queryKey: keys.settings,
    enabled,
    queryFn: async (): Promise<Settings> => {
      // select * so the app still works before migrations are run
      const row = unwrap(await supabase.from('settings').select('*').maybeSingle()) as Record<string, unknown> | null;
      return rowToSettings(row);
    },
  });
}

export type OnboardingAnswers = {
  deadline: string;
  birthday: string | null;
  targetAge: number;
  whyReasons: string[];
  whyNote: string;
  /** add a savings entry only when it differs from the latest one */
  savings: number | null;
  lang: Lang;
  displayName: string;
  role: Role | null;
  ageRange: string | null;
  wake: HHMM;
  bed: HHMM;
  workBlocks: Block[];
  skills: Skill[];
  badHabits: Habit[];
  monthlyIncome: number | null;
  moneyGoal: number;
  goalDate: string | null;
  consentVersion: string;
};

/** Save everything from the setup flow, then mark onboarding done */
export function useFinishOnboarding() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (a: OnboardingAnswers) => {
      if (a.savings !== null) {
        unwrap(
          await supabase
            .from('money_entries')
            .insert({ kind: 'nw', amount: a.savings, day: toDay(), note: a.lang === 'th' ? 'ยอดเริ่มต้น' : 'Starting balance' }),
        );
      }
      const res = await supabase.from('settings').upsert(
        {
          deadline: a.deadline,
          birthday: a.birthday,
          target_age: a.targetAge,
          why_reasons: a.whyReasons,
          why_note: a.whyNote,
          tasks_seeded: true,
          onboarded: true,
          display_name: a.displayName,
          role: a.role,
          age_range: a.ageRange,
          wake_time: a.wake,
          bed_time: a.bed,
          work_blocks: a.workBlocks,
          skills: a.skills,
          bad_habits: a.badHabits,
          monthly_income: a.monthlyIncome,
          money_goal: a.moneyGoal,
          goal_date: a.goalDate,
          consent_version: a.consentVersion,
          consented_at: new Date().toISOString(),
          committed_at: new Date().toISOString(),
          updated_at: new Date().toISOString(),
        },
        { onConflict: 'user_id' },
      );
      if (res.error && /column|schema cache/i.test(res.error.message)) {
        throw new Error('Run supabase/migrations/0005_public.sql in the Supabase SQL Editor, then try again.');
      }
      unwrap(res);
    },
    onSuccess: () => {
      // unlock the tabs right away (the navigator reads this)
      qc.setQueryData<Settings>(keys.settings, (old) => (old ? { ...old, onboarded: true } : old));
    },
    // returned promise is awaited before the caller's onSuccess runs
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.settings }),
        qc.invalidateQueries({ queryKey: keys.tasks }),
        qc.invalidateQueries({ queryKey: keys.money }),
      ]),
  });
}

/** Fields Settings can edit after setup */
export type SettingsPatch = Partial<
  Pick<Settings, 'displayName' | 'role' | 'wake' | 'bed' | 'workBlocks' | 'skills' | 'badHabits' | 'goalDate' | 'reviewDay'>
>;

/** Pure: only the given fields, as settings columns (+ updated_at) */
export function settingsPatchToRow(p: SettingsPatch): Record<string, unknown> {
  const row: Record<string, unknown> = {};
  if (p.displayName !== undefined) row.display_name = p.displayName.trim();
  if (p.role !== undefined) row.role = p.role;
  if (p.wake !== undefined) row.wake_time = p.wake;
  if (p.bed !== undefined) row.bed_time = p.bed;
  if (p.workBlocks !== undefined) row.work_blocks = p.workBlocks;
  if (p.skills !== undefined) row.skills = p.skills;
  if (p.badHabits !== undefined) row.bad_habits = p.badHabits;
  if (p.goalDate !== undefined) {
    // deadline is the pre-0005 column; keep both in step
    row.goal_date = p.goalDate;
    if (p.goalDate) row.deadline = p.goalDate;
  }
  if (p.reviewDay !== undefined) row.review_day = p.reviewDay;
  row.updated_at = new Date().toISOString();
  return row;
}

/** Save part of the settings row (profile edit, goal date, review day) */
export function useUpdateSettings() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (p: SettingsPatch) => {
      unwrap(await supabase.from('settings').upsert(settingsPatchToRow(p), { onConflict: 'user_id' }));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.settings }),
  });
}

/* ---------- to-do list ---------- */

const TASK_COLS = 'id, title, note, start_time, end_time, category, days, day, created_at, period_id, period_goal_id, source, remind';

export function useTasks() {
  return useQuery({
    queryKey: keys.tasks,
    queryFn: async () => unwrap(await supabase.from('tasks').select(TASK_COLS)) as Task[],
  });
}

/** Add (no id) or edit (with id) a task */
export function useSaveTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: TaskInput & { id?: string }) => {
      if (id) unwrap(await supabase.from('tasks').update(input).eq('id', id));
      else unwrap(await supabase.from('tasks').insert(input));
    },
    onMutate: async ({ id, ...input }) => {
      await qc.cancelQueries({ queryKey: keys.tasks });
      const prev = qc.getQueryData<Task[]>(keys.tasks);
      qc.setQueryData<Task[]>(keys.tasks, (old = []) =>
        id
          ? old.map((t) => (t.id === id ? { ...t, ...input } : t))
          : [
              ...old,
              {
                period_id: null,
                period_goal_id: null,
                source: 'user',
                remind: false,
                ...input,
                id: `tmp-${Date.now()}`,
                created_at: new Date().toISOString(),
              },
            ],
      );
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(keys.tasks, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.tasks }),
  });
}

export function useDeleteTask() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (id: string) => {
      unwrap(await supabase.from('tasks').delete().eq('id', id));
      // ticks for a deleted task are no longer needed
      unwrap(await supabase.from('habit_logs').delete().eq('habit_id', id));
    },
    onMutate: async (id) => {
      await qc.cancelQueries({ queryKey: keys.tasks });
      const prev = qc.getQueryData<Task[]>(keys.tasks);
      qc.setQueryData<Task[]>(keys.tasks, (old) => old?.filter((t) => t.id !== id));
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(keys.tasks, ctx?.prev),
    onSettled: () => {
      qc.invalidateQueries({ queryKey: keys.tasks });
      qc.invalidateQueries({ queryKey: ['habits'] });
    },
  });
}

/* ---------- AI weekly coach ---------- */

export type CoachSuggestion = {
  title: string;
  note: string;
  category: TaskInput['category'];
  /** weekdays to repeat on; empty = one-off */
  days: number[];
  reason: string;
};
export type CoachPace = 'on_track' | 'close' | 'behind' | 'not_enough_data';
export type CoachReview = {
  id: string;
  lang: Lang;
  created_at: string;
  review: {
    headline: string;
    summary: string;
    wins: string[];
    focus: string;
    /** old reviews: 3 tasks to add */
    suggestions?: CoachSuggestion[];
    /** newer reviews: plan changes to apply (cleaned by the server with cleanChanges) */
    changes?: PlanChange[];
  };
  stats: {
    savings?: {
      now_baht: number;
      needed_per_month_baht: number;
      actual_per_month_baht: number | null;
      pace: CoachPace;
    };
    todos_last_7_days?: { planned: number; done: number; percent: number | null };
  };
};

const coachKey = ['coach'] as const;

/**
 * The latest reviews (newest first), used to show the last one and count the allowance.
 * PLUS_DAILY (10) newest reviews are enough to count both Free (4 / month) and Plus (10 / day).
 */
export function useCoachReviews() {
  return useQuery({
    queryKey: coachKey,
    queryFn: async () => {
      const res = await supabase
        .from('coach_reviews')
        .select('id, lang, created_at, review, stats')
        .order('created_at', { ascending: false })
        .limit(PLUS_DAILY);
      if (res.error && /coach_reviews|schema cache|does not exist/i.test(res.error.message)) {
        throw new Error('Run supabase/migrations/0004_coach.sql in the Supabase SQL Editor first.');
      }
      return unwrap(res) as CoachReview[];
    },
  });
}

/**
 * Coach reviews left, computed like the server does (coachAllowance in @shared/limits).
 * Only a hint for the UI: the weekly-coach function has the final say.
 */
export function useCoachAllowance(): {
  allowance: Allowance | null;
  plus: boolean;
  isLoading: boolean;
  error: Error | null;
} {
  const reviews = useCoachReviews();
  const { plus, loading } = usePlus();
  if (reviews.isLoading || loading || !reviews.data) {
    return { allowance: null, plus: false, isLoading: reviews.isLoading || loading, error: reviews.error };
  }
  const now = new Date();
  return {
    allowance: coachAllowance({ plus, createdAt: reviews.data.map((r) => r.created_at), now }),
    plus,
    isLoading: false,
    error: null,
  };
}

export type CoachLimitReason = 'free_monthly' | 'plus_daily';

export class CoachError extends Error {
  constructor(
    public code: string,
    message: string,
    public nextAt?: string,
    public reason?: CoachLimitReason,
  ) {
    super(message);
  }
}

/** Ask the coach for a new weekly review (calls the weekly-coach Edge Function) */
export function useRequestCoachReview() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (lang: Lang) => {
      const { data, error } = await supabase.functions.invoke('weekly-coach', { body: { lang, today: toDay() } });
      if (error) {
        // the function answers errors as JSON: { error, message?, reason?, next_at? }
        let body: { error?: string; message?: string; next_at?: string; reason?: string } = {};
        const ctx = (error as { context?: unknown }).context;
        if (ctx instanceof Response) body = await ctx.json().catch(() => ({}));
        const reason = body.reason === 'free_monthly' || body.reason === 'plus_daily' ? body.reason : undefined;
        throw new CoachError(body.error ?? 'network', body.message ?? error.message, body.next_at, reason);
      }
      return data as CoachReview & { remaining: number | null };
    },
    onSuccess: (review) => {
      qc.setQueryData<CoachReview[]>(coachKey, (old = []) => [review, ...old].slice(0, PLUS_DAILY));
    },
    onError: (e) => {
      // the server's count or the entitlement may differ from ours: refresh both
      if (e instanceof CoachError && e.code === 'limit_reached') {
        qc.invalidateQueries({ queryKey: coachKey });
        qc.invalidateQueries({ queryKey: entitlementKey });
      }
    },
  });
}
