/**
 * Shown right after setup. Builds the plan (generate-plan Edge Function, up to ~2 minutes), then
 * shows the first period, its goals, today's first tasks and the playbook's first principles.
 * A Free user replaying setup (`from: 'replay'`) gets `plus_required`: skip quietly, keep the current plan.
 * Anywhere else `plus_required` shows a message: from Settings' re-tune it means Plus hasn't reached
 * the server yet (the entitlement query is refreshed). "Use the standard plan" asks for the playbook
 * plan directly (`playbook: true`), without the AI.
 * A Plus user who used today's plan builds gets `limit_reached`: say when they come back.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useQueryClient } from '@tanstack/react-query';
import { useEffect, useMemo, useRef } from 'react';
import { ActivityIndicator, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { PillButton } from '@/components/onboarding';
import { AppText, Card, SectionTitle } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { parseDay, toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { PlanError, planModeFrom, useGeneratePlan, useGoals, usePeriodMap, usePeriods } from '@/lib/plan-queries';
import { entitlementKey } from '@/lib/purchases';
import { useSettings, useTasks } from '@/lib/queries';
import { occursOn, sortTasks } from '@/lib/tasks';
import { playbookById } from '@shared/playbooks';
import { bangkokToday } from '@shared/profile';

export default function PlanReadyScreen() {
  const c = useTheme();
  const insets = useSafeAreaInsets();
  const { t, lang, short, long } = useI18n();
  const { mode: modeParam, from } = useLocalSearchParams<{ mode?: string; from?: string }>();
  const initialMode = planModeFrom(modeParam);
  const fromReplay = from === 'replay';
  const qc = useQueryClient();
  const generate = useGeneratePlan();
  const started = useRef(false);

  const settings = useSettings();
  const periods = usePeriods();
  const goals = useGoals();
  const tasks = useTasks();
  const periodMap = usePeriodMap();

  const run = (mode: 'first' | 'retune', playbook = false) =>
    generate.mutate(
      { mode, playbook },
      {
        onError: (e) => {
          if (!(e instanceof PlanError) || e.code !== 'plus_required') return;
          // a Free user replaying setup: keep the current plan and go on
          if (fromReplay) router.replace('/(tabs)');
          // otherwise the server hasn't seen Plus yet (or it lapsed): refresh what we show
          else qc.invalidateQueries({ queryKey: entitlementKey });
        },
      },
    );

  useEffect(() => {
    if (started.current) return; // React strict mode runs effects twice in dev
    started.current = true;
    run(initialMode);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const first = periods.data?.[0];
  const firstGoals = useMemo(() => (goals.data ?? []).filter((g) => g.period_id === first?.id), [goals.data, first?.id]);
  const todayTasks = useMemo(() => {
    const today = toDay();
    return (tasks.data ?? [])
      .filter((x) => x.start_time && occursOn(x, today, periodMap))
      .sort(sortTasks)
      .slice(0, 3);
  }, [tasks.data, periodMap]);
  const principles = (settings.data?.playbookId ? playbookById(settings.data.playbookId)?.principles : undefined)?.slice(0, 3) ?? [];

  const wrap = (children: React.ReactNode) => (
    <View style={{ flex: 1, backgroundColor: c.background }}>{children}</View>
  );

  // plus_required on a replay is handled in onError (we navigate away); keep the spinner up meanwhile
  const plusRequired = generate.error instanceof PlanError && generate.error.code === 'plus_required';
  const skipping = plusRequired && fromReplay;

  if (generate.isPending || generate.isIdle || skipping) {
    return wrap(
      <View style={styles.center}>
        <ActivityIndicator color={c.text} size="large" />
        <AppText variant="title" style={styles.text}>
          {t('pr_generating')}
        </AppText>
        <AppText muted style={styles.text}>
          {t('pr_generating_sub')}
        </AppText>
      </View>,
    );
  }

  if (generate.isError && generate.error.code === 'limit_reached') {
    const nextAt = generate.error.nextAt;
    // limits reset at 00:00 Bangkok time: show that calendar date whatever the phone's time zone
    const date = nextAt ? long(parseDay(bangkokToday(new Date(nextAt)))) : null;
    return wrap(
      <View style={[styles.center, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <AppText variant="title" style={styles.text}>
          {t('pr_limit_title')}
        </AppText>
        <AppText muted style={styles.text}>
          {date ? t('pr_limit_body', { date }) : t('pr_limit_body_later')}
        </AppText>
        <View style={styles.actions}>
          <PillButton label={t('pr_skip')} onPress={() => router.replace('/(tabs)')} />
        </View>
      </View>,
    );
  }

  if (plusRequired) {
    const retune = initialMode === 'retune';
    return wrap(
      <View style={[styles.center, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <AppText variant="title" style={styles.text}>
          {retune ? t('pr_plus_pending_title') : t('pr_plus_needed_title')}
        </AppText>
        <AppText muted style={styles.text}>
          {retune ? t('pr_plus_pending_body') : t('pr_plus_needed_body')}
        </AppText>
        <View style={styles.actions}>
          {retune ? (
            <PillButton label={t('pr_retry')} onPress={() => run(initialMode)} />
          ) : (
            <PillButton label={t('st_get_plus')} onPress={() => router.replace('/paywall')} />
          )}
          <PillButton tone="plain" label={t('pr_skip')} onPress={() => router.replace('/(tabs)')} />
        </View>
      </View>,
    );
  }

  if (generate.isError) {
    const profile = generate.error.code === 'profile_incomplete';
    return wrap(
      <View style={[styles.center, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <AppText variant="title" style={styles.text}>
          {t('pr_error_title')}
        </AppText>
        <AppText muted style={styles.text}>
          {profile ? t('pr_error_profile') : t('pr_error_body')}
        </AppText>
        <View style={styles.actions}>
          {!profile ? <PillButton label={t('pr_retry')} onPress={() => run(initialMode)} /> : null}
          {!profile ? <PillButton tone="plain" label={t('pr_standard')} onPress={() => run(initialMode, true)} /> : null}
          {profile ? (
            <PillButton
              label={t('pr_setup')}
              onPress={() => router.replace({ pathname: '/onboarding', params: { replay: '1' } })}
            />
          ) : null}
          {profile ? <PillButton tone="plain" label={t('pr_skip')} onPress={() => router.replace('/(tabs)')} /> : null}
        </View>
      </View>,
    );
  }

  return wrap(
    <>
      <ScrollView
        contentContainerStyle={{
          paddingTop: insets.top + Spacing.xl,
          paddingHorizontal: Spacing.lg,
          paddingBottom: Spacing.xl,
        }}>
        <View style={styles.inner}>
          <AppText variant="title">{t('pr_ready_title')}</AppText>
          <AppText muted style={{ marginTop: Spacing.xs }}>
            {t('pr_ready_sub')}
          </AppText>

          {first ? (
            <>
              <SectionTitle title={t('pr_first_period')} />
              <Card>
                <AppText weight="semibold">{first.title}</AppText>
                <AppText variant="caption">
                  {short(parseDay(first.start_date))} - {short(parseDay(first.end_date))}
                </AppText>
              </Card>
            </>
          ) : (
            <AppText muted style={{ marginTop: Spacing.lg }}>
              {t('pr_no_plan')}
            </AppText>
          )}

          {firstGoals.length ? (
            <>
              <SectionTitle title={t('pr_goals')} />
              <Card>
                {firstGoals.map((g) => (
                  <AppText key={g.id}>{`• ${g.title}`}</AppText>
                ))}
              </Card>
            </>
          ) : null}

          <SectionTitle title={t('pr_today')} />
          <Card>
            {todayTasks.length ? (
              todayTasks.map((x) => (
                <View key={x.id} style={styles.row}>
                  <AppText variant="caption" style={{ width: 48 }}>
                    {x.start_time}
                  </AppText>
                  <AppText style={{ flex: 1 }}>{x.title}</AppText>
                </View>
              ))
            ) : (
              <AppText muted>{t('pr_today_none')}</AppText>
            )}
          </Card>

          {principles.length ? (
            <>
              <SectionTitle title={t('pr_principles')} />
              <Card>
                {principles.map((p, i) => (
                  <AppText key={i}>{`• ${p[lang]}`}</AppText>
                ))}
              </Card>
            </>
          ) : null}
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <View style={styles.inner}>
          <PillButton label={t('pr_start')} onPress={() => router.replace('/(tabs)')} />
        </View>
      </View>
    </>,
  );
}

const styles = StyleSheet.create({
  center: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: Spacing.md, paddingHorizontal: Spacing.xl },
  text: { textAlign: 'center' },
  actions: { width: '100%', maxWidth: MaxContentWidth, gap: Spacing.sm, marginTop: Spacing.lg },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center', gap: Spacing.sm },
  row: { flexDirection: 'row', gap: Spacing.sm },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
});
