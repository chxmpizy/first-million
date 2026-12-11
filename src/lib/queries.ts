import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { DEFAULT_DEADLINE } from '@/data/roadmap';
import { supabase } from '@/lib/supabase';

export type MoneyKind = 'biz' | 'job' | 'nw';
export type MoneyEntry = { id: string; day: string; kind: MoneyKind; amount: number; note: string };
export type NewMoneyEntry = Omit<MoneyEntry, 'id'>;

const keys = {
  checks: ['checks'] as const,
  habits: (since: string) => ['habits', since] as const,
  money: ['money'] as const,
  settings: ['settings'] as const,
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

export function useSettings() {
  return useQuery({
    queryKey: keys.settings,
    queryFn: async () => {
      const row = unwrap(await supabase.from('settings').select('deadline').maybeSingle()) as
        { deadline: string } | null;
      return { deadline: row?.deadline ?? DEFAULT_DEADLINE };
    },
  });
}

export function useSaveDeadline() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (deadline: string) => {
      unwrap(
        await supabase
          .from('settings')
          .upsert({ deadline, updated_at: new Date().toISOString() }, { onConflict: 'user_id' }),
      );
    },
    onSettled: () => qc.invalidateQueries({ queryKey: keys.settings }),
  });
}
