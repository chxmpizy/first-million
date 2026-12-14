/**
 * Plan tab: the money goal, then the plan's periods with their goals, then settings.
 *
 * Sections, top to bottom (components in src/components/plan/ and src/components/goals/):
 *   1. SavingsCard          money goal with savings progress
 *   2. PeriodCard × N       each period with its goals (+/- buttons, edit, add); the active one opens by default
 *   3. Settings (until the Settings tab exists):
 *      - LanguageSetting       English / ไทย
 *      - ReplayOnboardingCard  run setup again
 *      - DeadlineSetting       goal date
 *   4. Sign out button (also in the header)
 *
 * Progress is computed from habit logs (shared/progress.ts); only the +/- adjust is stored.
 */
import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';

import { SavingsCard } from '@/components/goals';
import { DeadlineSetting, LanguageSetting, PeriodCard, ReplayOnboardingCard } from '@/components/plan';
import { AppText, Button, Card, IconButton, QueryState, Screen, SectionTitle } from '@/components/ui';
import { daysBetween, parseDay, toDay } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useAdjustGoal, useGoals, usePeriods, useSaveGoal, useSavePeriod, type PeriodGoal } from '@/lib/plan-queries';
import { useHabitLogs, useMoney, useSettings, useTasks } from '@/lib/queries';
import { supabase } from '@/lib/supabase';
import { goalProgress, periodMoney, periodStatus } from '@shared/progress';

export default function PlanScreen() {
  const { t } = useI18n();
  const settings = useSettings();
  const periods = usePeriods();
  const goals = useGoals();
  const tasks = useTasks();
  const money = useMoney();
  const adjust = useAdjustGoal();
  const saveGoal = useSaveGoal();
  const savePeriod = useSavePeriod();
  const today = toDay();
  const [openId, setOpenId] = useState<string | null | undefined>(undefined);

  const list = useMemo(() => periods.data ?? [], [periods.data]);
  const since = list[0]?.start_date ?? today;
  const logs = useHabitLogs(since);
  const logRows = useMemo(
    () => [...(logs.data ?? [])].map((k) => ({ day: k.slice(0, 10), habit_id: k.slice(11) })),
    [logs.data],
  );

  const f = computeFigures(money.data);
  const goalDate = settings.data?.goalDate ?? settings.data?.deadline;
  const daysLeft = goalDate ? Math.max(0, daysBetween(new Date(), parseDay(goalDate))) : null;

  // active period opens by default; if none is active, the next upcoming one
  const defaultOpen = (list.find((p) => periodStatus(p, today) === 'active') ?? list.find((p) => periodStatus(p, today) === 'upcoming'))?.id ?? null;
  const open = openId === undefined ? defaultOpen : openId;

  const fail = (e: Error) => notify(t('save_failed'), e.message);

  function signOut() {
    const go = () => supabase.auth.signOut();
    if (Platform.OS === 'web') {
      if (window.confirm(t('sign_out_q'))) go();
      return;
    }
    Alert.alert(t('sign_out_q'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('sign_out'), style: 'destructive', onPress: go },
    ]);
  }

  return (
    <Screen
      title={t('plan_title')}
      subtitle={t('plan_sub')}
      right={<IconButton icon="logout" label={t('sign_out')} onPress={signOut} />}>
      <QueryState loading={periods.isLoading || goals.isLoading} error={periods.error ?? goals.error ?? money.error} />

      <SavingsCard f={f} goal={settings.data?.moneyGoal ?? 1_000_000} daysLeft={daysLeft} />

      {!periods.isLoading && list.length === 0 ? (
        <Card>
          <AppText weight="medium">{t('plan_empty')}</AppText>
          <AppText variant="caption" style={{ marginBottom: 12 }}>
            {t('plan_empty_body')}
          </AppText>
          <Button label={t('plan_setup')} icon="arrowRight" onPress={() => router.push({ pathname: '/plan-ready', params: { mode: 'first' } })} />
        </Card>
      ) : null}

      {list.map((p, i) => {
        const pGoals = (goals.data ?? []).filter((g) => g.period_id === p.id);
        const progress = Object.fromEntries(pGoals.map((g) => [g.id, goalProgress(g, p, tasks.data ?? [], logRows)]));
        return (
          <PeriodCard
            key={p.id}
            period={p}
            status={periodStatus(p, today)}
            goals={pGoals}
            progress={progress}
            money={periodMoney(money.data ?? [], p)}
            open={open === p.id}
            index={i}
            onToggle={() => setOpenId(open === p.id ? null : p.id)}
            onAdjust={(id, delta) => adjust.mutate({ id, delta }, { onError: fail })}
            onSaveGoal={(g: PeriodGoal, title, target) =>
              saveGoal.mutate({ id: g.id, period_id: g.period_id, seq: g.seq, title, target }, { onError: fail })
            }
            onAddGoal={(title, target) =>
              saveGoal.mutate(
                { period_id: p.id, seq: Math.max(0, ...pGoals.map((g) => g.seq)) + 1, title, target },
                { onError: fail },
              )
            }
            onSaveMoneyTarget={(v) => savePeriod.mutate({ id: p.id, money_target: v }, { onError: fail })}
          />
        );
      })}

      <SectionTitle title={t('settings')} />
      <LanguageSetting />
      <ReplayOnboardingCard settings={settings.data} />
      <DeadlineSetting settings={settings.data} />
      <Button label={t('sign_out')} kind="danger" icon="logout" onPress={signOut} />
    </Screen>
  );
}
