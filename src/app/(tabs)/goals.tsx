import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  Chip,
  Icon,
  PressableScale,
  ProgressBar,
  QueryState,
  Screen,
  SectionTitle,
  Stat,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useContent } from '@/data/content';
import { GOAL, type Milestone } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { baht, daysBetween, parseDay } from '@/lib/date';
import { computeFigures, type Figures } from '@/lib/figures';
import { useChecks, useMoney, useSettings, useToggleCheck } from '@/lib/queries';

function progressOf(m: Milestone, f: Figures, manualDone: boolean) {
  if (m.kind === 'manual') return { value: manualDone ? 1 : 0, current: 0 };
  const current = m.kind === 'biz' ? f.bizTotal : m.kind === 'nw' ? f.netWorth : f.bestMonth;
  return { value: Math.min(1, current / m.target), current };
}

export default function GoalsScreen() {
  const c = useTheme();
  const { t } = useI18n();
  const { milestones: MILESTONES } = useContent();
  const money = useMoney();
  const settings = useSettings();
  const checks = useChecks();
  const toggle = useToggleCheck();
  const f = computeFigures(money.data);
  const deadline = settings.data?.deadline;
  const daysLeft = deadline ? Math.max(0, daysBetween(new Date(), parseDay(deadline))) : null;
  const reachedCount = MILESTONES.filter((m) => progressOf(m, f, !!checks.data?.[m.id]).value >= 1).length;

  return (
    <Screen title={t('goals_title')} subtitle={t('goals_sub')}>
      <QueryState loading={money.isLoading} error={money.error ?? checks.error} />

      <Card tone="inverse">
        <View style={styles.head}>
          <AppText variant="caption" color={c.inverseMuted}>
            {t('savings_now')}
            {f.netWorthIsDefault ? t('starting_value') : ''}
          </AppText>
          <Chip label={`${((f.netWorth / GOAL) * 100).toFixed(1)}%`} tone="inverse" />
        </View>
        <AppText variant="number" color={c.onInverse}>
          {baht(f.netWorth)}
        </AppText>
        <AppText variant="caption" color={c.inverseMuted} style={{ marginBottom: Spacing.md }}>
          {t('of_goal', { goal: baht(GOAL) })}
        </AppText>
        <ProgressBar value={f.netWorth / GOAL} color={c.accent} track={c.inverseSoft} height={12} />
        <View style={[styles.stats, { borderTopColor: c.inverseSoft }]}>
          <Stat
            label={t('days_left')}
            value={daysLeft === null ? '–' : daysLeft.toLocaleString('en-US')}
            color={c.onInverse}
            sub={c.inverseMuted}
          />
          <Stat label={t('biz_total')} value={baht(f.bizTotal)} color={c.onInverse} sub={c.inverseMuted} />
          <Stat label={t('this_month')} value={baht(f.thisMonth)} color={c.onInverse} sub={c.inverseMuted} />
        </View>
      </Card>

      <SectionTitle
        title={t('milestones')}
        right={<Chip label={t('reached', { n: reachedCount, t: MILESTONES.length })} tone={reachedCount ? 'success' : 'surface'} />}
      />

      {MILESTONES.map((m, i) => {
        const manualDone = !!checks.data?.[m.id];
        const p = progressOf(m, f, manualDone);
        const reached = p.value >= 1;
        const body = (
          <>
            <View style={styles.msHead}>
              <View style={[styles.badge, { backgroundColor: reached ? c.accent : c.background }]}>
                {reached ? (
                  <Icon name="check" size={18} color={c.onAccent} />
                ) : (
                  <AppText weight="medium">{i + 1}</AppText>
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText weight="medium">{m.title}</AppText>
                <AppText variant="caption">
                  {m.kind === 'manual'
                    ? manualDone ? t('manual_done') : t('manual_tap')
                    : `${baht(p.current)} / ${baht(m.target)}${m.kind === 'month' ? t('best_month_note') : ''}`}
                </AppText>
              </View>
              <Chip label={m.due} tone={reached ? 'success' : 'surface'} style={!reached && { backgroundColor: c.background }} />
            </View>
            {m.kind !== 'manual' ? (
              <View style={{ marginTop: Spacing.md }}>
                <ProgressBar value={p.value} height={6} color={reached ? c.accent : c.primary} />
              </View>
            ) : null}
          </>
        );
        return (
          <Card key={m.id} index={i} style={{ padding: Spacing.lg }}>
            {m.kind === 'manual' ? (
              <PressableScale
                haptic
                scaleTo={0.98}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: manualDone }}
                onPress={() => toggle.mutate({ id: m.id, done: !manualDone })}>
                {body}
              </PressableScale>
            ) : (
              body
            )}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm },
  stats: { flexDirection: 'row', gap: Spacing.md, marginTop: Spacing.lg, paddingTop: Spacing.lg, borderTopWidth: StyleSheet.hairlineWidth },
  msHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
