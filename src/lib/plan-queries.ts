import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useMemo } from 'react';

import { useI18n } from '@/lib/i18n';
import { supabase } from '@/lib/supabase';
import type { Period } from '@/lib/tasks';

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

export function usePeriods() {
  return useQuery({
    queryKey: keys.periods,
    queryFn: async (): Promise<Period[]> => {
      const rows = unwrap(
        await supabase
          .from('periods')
          .select('id, seq, title, start_date, end_date, money_target')
          .order('seq', { ascending: true }),
      ) as (Omit<Period, 'money_target'> & { money_target: number | string | null })[];
      // Postgres numeric arrives as a string through PostgREST
      return rows.map((r) => ({ ...r, money_target: r.money_target === null ? null : Number(r.money_target) }));
    },
  });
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

export type PlanErrorCode = 'plus_required' | 'profile_incomplete' | 'failed';

export class PlanError extends Error {
  constructor(
    public code: PlanErrorCode,
    message: string,
  ) {
    super(message);
  }
}

const CODES: PlanErrorCode[] = ['plus_required', 'profile_incomplete', 'failed'];

/** Ask the generate-plan Edge Function for a plan. It can take up to ~2 minutes; there is no client timeout. */
export function useGeneratePlan() {
  const qc = useQueryClient();
  const { lang } = useI18n();
  return useMutation<{ periods: number; source: 'ai' | 'playbook' }, PlanError, { mode: 'first' | 'retune' }>({
    mutationFn: async ({ mode }) => {
      const { data, error } = await supabase.functions.invoke('generate-plan', { body: { mode, lang } });
      if (error) {
        let body: { error?: string } = {};
        const ctx = (error as { context?: unknown }).context;
        if (ctx instanceof Response) body = await ctx.json().catch(() => ({}));
        const code = CODES.find((c) => c === body.error) ?? 'failed';
        throw new PlanError(code, error.message);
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
