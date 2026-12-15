import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { Period } from '@/lib/tasks';
import type { PlanChange } from '@shared/changes';
import { periodStatus } from '@shared/progress';

export type { Period };
export type PeriodGoal = {
  id: string;
  period_id: string;
  seq: number;
  title: string;
  target: number;
  adjust: number;
  source: string;
};

const keys = {
  periods: ['periods'] as const,
  goals: ['period_goals'] as const,
};

function unwrap<T>(res: { data: T | null; error: { message: string } | null }): T {
  if (res.error) throw new Error(res.error.message);
  return res.data as T;
}

async function fetchPeriods(): Promise<Period[]> {
  const rows = unwrap(
    await supabase
      .from('periods')
      .select('id, seq, title, start_date, end_date, money_target')
      .order('seq', { ascending: true }),
  ) as (Omit<Period, 'money_target'> & { money_target: number | string | null })[];
  // Postgres numeric arrives as a string through PostgREST
  return rows.map((r) => ({ ...r, money_target: r.money_target === null ? null : Number(r.money_target) }));
}

export function usePeriods() {
  return useQuery({ queryKey: keys.periods, queryFn: fetchPeriods });
}

/** periods by id, for occursOn; undefined data gives an empty map (period tasks stay hidden until loaded) */
export function usePeriodMap(): Map<string, Period> {
  const { data } = usePeriods();
  return useMemo(() => new Map((data ?? []).map((p) => [p.id, p])), [data]);
}

export function useGoals() {
  return useQuery({
    queryKey: keys.goals,
    queryFn: async () =>
      unwrap(
        await supabase
          .from('period_goals')
          .select('id, period_id, seq, title, target, adjust, source')
          .order('seq', { ascending: true }),
      ) as PeriodGoal[],
  });
}

/** Route param -> generation mode; anything but 'retune' is the first-setup mode */
export const planModeFrom = (v: unknown): 'first' | 'retune' => (v === 'retune' ? 'retune' : 'first');

/** limit_reached = Plus used today's plan generations (reason 'plan_daily'); nextAt = when they come back */
export type PlanErrorCode = 'plus_required' | 'limit_reached' | 'profile_incomplete' | 'failed';

export class PlanError extends Error {
  constructor(
    public code: PlanErrorCode,
    message: string,
    public nextAt?: string,
  ) {
    super(message);
  }
}

const CODES: PlanErrorCode[] = ['plus_required', 'limit_reached', 'profile_incomplete', 'failed'];

/** Ask the generate-plan Edge Function for a plan. It can take up to ~2 minutes; there is no client timeout. */
export function useGeneratePlan() {
  const qc = useQueryClient();
  const { lang } = useI18n();
  return useMutation<{ periods: number; source: 'ai' | 'playbook' }, PlanError, { mode: 'first' | 'retune' }>({
    mutationFn: async ({ mode }) => {
      const { data, error } = await supabase.functions.invoke('generate-plan', { body: { mode, lang } });
      if (error) {
        let body: { error?: string; next_at?: string } = {};
        const ctx = (error as { context?: unknown }).context;
        if (ctx instanceof Response) body = await ctx.json().catch(() => ({}));
        const code = CODES.find((c) => c === body.error) ?? 'failed';
        throw new PlanError(code, error.message, typeof body.next_at === 'string' ? body.next_at : undefined);
      }
      return data as { periods: number; source: 'ai' | 'playbook' };
    },
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: keys.periods }),
        qc.invalidateQueries({ queryKey: keys.goals }),
        qc.invalidateQueries({ queryKey: ['tasks'] }),
        qc.invalidateQueries({ queryKey: ['settings'] }),
      ]),
  });
}

/** +1 / -1 on a goal's manual adjust. Progress itself is computed (shared/progress), never stored. */
export function useAdjustGoal() {
  const qc = useQueryClient();
  return useMutation({
    // taps run one after another: each reads the stored adjust, so parallel runs would lose taps
    scope: { id: 'adjust-goal' },
    mutationFn: async ({ id, delta }: { id: string; delta: 1 | -1 }) => {
      const row = unwrap(await supabase.from('period_goals').select('adjust').eq('id', id).single()) as { adjust: number };
      unwrap(await supabase.from('period_goals').update({ adjust: row.adjust + delta }).eq('id', id));
    },
    onMutate: async ({ id, delta }) => {
      await qc.cancelQueries({ queryKey: keys.goals });
      const prev = qc.getQueryData<PeriodGoal[]>(keys.goals);
      qc.setQueryData<PeriodGoal[]>(keys.goals, (old) => old?.map((g) => (g.id === id ? { ...g, adjust: g.adjust + delta } : g)));
      return { prev };
    },
    onError: (_e, _v, ctx) => qc.setQueryData(keys.goals, ctx?.prev),
    onSettled: () => qc.invalidateQueries({ queryKey: keys.goals }),
  });
}

export type GoalInput = { id?: string; period_id: string; seq: number; title: string; target: number };

/** Edit a goal's title / target, or add a new one (source 'user') */
export function useSaveGoal() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...input }: GoalInput) => {
      if (id) unwrap(await supabase.from('period_goals').update({ title: input.title, target: input.target }).eq('id', id));
      else unwrap(await supabase.from('period_goals').insert({ ...input, source: 'user' }));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.goals }),
  });
}

/** Edit a period's title or money target */
export function useSavePeriod() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async ({ id, ...patch }: { id: string; title?: string; money_target?: number | null }) => {
      unwrap(await supabase.from('periods').update(patch).eq('id', id));
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.periods }),
  });
}

/** `index` = the change that failed (0-based); the ones before it were applied */
export class ApplyError extends Error {
  constructor(
    public index: number,
    message: string,
  ) {
    super(message);
  }
}

/** One coach change through supabase-js; RLS limits every write to the user's own rows */
async function applyChange(c: PlanChange, periodId: string | null): Promise<void> {
  switch (c.op) {
    case 'add_task':
      unwrap(
        await supabase.from('tasks').insert({
          title: c.task.title,
          note: c.task.note,
          category: c.task.category,
          days: c.task.days,
          day: null,
          start_time: c.task.start,
          end_time: c.task.end,
          remind: c.task.remind,
          source: 'coach',
          period_id: periodId,
        }),
      );
      return;
    case 'move_task': {
      // a one-off keeps its date; a repeating task gets the new days (all of them, by design)
      const row = unwrap(await supabase.from('tasks').select('day').eq('id', c.taskId).single()) as { day: string | null };
      const patch = row.day || !c.days.length ? { start_time: c.start, end_time: c.end } : { start_time: c.start, end_time: c.end, days: c.days };
      unwrap(await supabase.from('tasks').update(patch).eq('id', c.taskId));
      return;
    }
    case 'remove_task':
      // exactly this one task, never a bulk delete
      unwrap(await supabase.from('tasks').delete().eq('id', c.taskId));
      unwrap(await supabase.from('habit_logs').delete().eq('habit_id', c.taskId));
      return;
    case 'set_goal_target':
      unwrap(await supabase.from('period_goals').update({ target: c.target }).eq('id', c.goalId));
      return;
  }
}

/**
 * Apply coach changes one after another. Stops at the first failure (ApplyError says which);
 * the queries are refetched either way so the screens match the database. Task reminders
 * follow the tasks query, so they reschedule on their own.
 */
export function useApplyChanges() {
  const qc = useQueryClient();
  return useMutation<number, ApplyError, PlanChange[]>({
    scope: { id: 'apply-changes' },
    mutationFn: async (changes) => {
      const today = toDay();
      let periods: Period[];
      try {
        periods = await qc.ensureQueryData({ queryKey: keys.periods, queryFn: fetchPeriods });
      } catch (e) {
        throw new ApplyError(0, (e as Error).message);
      }
      const active = periods.find((p) => periodStatus(p, today) === 'active') ?? null;
      for (let i = 0; i < changes.length; i++) {
        try {
          await applyChange(changes[i], active?.id ?? null);
        } catch (e) {
          throw new ApplyError(i, (e as Error).message);
        }
      }
      return changes.length;
    },
    onSettled: () =>
      Promise.all([
        qc.invalidateQueries({ queryKey: ['tasks'] }),
        qc.invalidateQueries({ queryKey: keys.goals }),
        qc.invalidateQueries({ queryKey: ['habits'] }),
      ]),
  });
}
