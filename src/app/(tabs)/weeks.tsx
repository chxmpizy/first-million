import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Card,
  CheckRow,
  Chip,
  Icon,
  PressableScale,
  ProgressBar,
  QueryState,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useContent } from '@/data/content';
import { ROADMAP_START, weekTaskId } from '@/data/roadmap';
import { useTheme } from '@/hooks/use-theme';
import { addDays, daysBetween } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { useChecks, useToggleCheck } from '@/lib/queries';

export default function WeeksScreen() {
  const c = useTheme();
  const { t, short } = useI18n();
  const { weeks: WEEKS } = useContent();
  const current = Math.floor(daysBetween(ROADMAP_START, new Date()) / 7);
  const focus = Math.min(Math.max(current, 0), WEEKS.length - 1);
  const [open, setOpen] = useState<number | null>(focus);
  const checks = useChecks();
  const toggle = useToggleCheck();
  const done = checks.data ?? {};

  const idsOf = (i: number) => WEEKS[i].tasks.map((_, j) => weekTaskId(i, j));
  const countOf = (i: number) => idsOf(i).filter((id) => done[id]).length;
  const total = WEEKS.reduce((n, w) => n + w.tasks.length, 0);
  const totalDone = WEEKS.reduce((n, _, i) => n + countOf(i), 0);
  const fw = WEEKS[focus];
  const fStart = addDays(ROADMAP_START, focus * 7);

  return (
    <Screen title={t('weeks_title')} subtitle={t('weeks_sub')}>
      {/* สัปดาห์ปัจจุบัน */}
      <Card tone="inverse">
        <View style={styles.head}>
          <Chip
            label={current < 0 ? t('starts_on', { date: short(ROADMAP_START) }) : t('week_n', { n: focus + 1 })}
            tone="inverse"
          />
          <AppText variant="caption" color={c.inverseMuted}>
            {short(fStart)} – {short(addDays(fStart, 6))}
          </AppText>
        </View>
        <AppText variant="title" color={c.onInverse} style={{ marginTop: Spacing.md }}>
          {fw.title}
        </AppText>
        <AppText color={c.inverseMuted} style={{ marginBottom: Spacing.lg }}>
          {t('target', { t: fw.target })}
        </AppText>
        <View style={styles.head}>
          <AppText variant="caption" color={c.inverseMuted}>
            {t('this_week')}
          </AppText>
          <AppText variant="label" color={c.onInverse}>
            {countOf(focus)}/{fw.tasks.length}
          </AppText>
        </View>
        <ProgressBar value={countOf(focus) / fw.tasks.length} color={c.accent} track={c.inverseSoft} />
        <View style={[styles.head, { marginTop: Spacing.md }]}>
          <AppText variant="caption" color={c.inverseMuted}>
            {t('all_12')}
          </AppText>
          <AppText variant="label" color={c.onInverse}>
            {totalDone}/{total}
          </AppText>
        </View>
        <ProgressBar value={totalDone / total} color={c.onInverse} track={c.inverseSoft} height={6} />
      </Card>

      <SectionTitle title={t('all_weeks')} right={<AppText variant="caption">{t('tap_to_open')}</AppText>} />
      <QueryState loading={checks.isLoading} error={checks.error} />

      {WEEKS.map((w, i) => {
        const start = addDays(ROADMAP_START, i * 7);
        const ids = idsOf(i);
        const n = countOf(i);
        const isOpen = open === i;
        const isNow = i === current;
        const complete = n === ids.length;
        return (
          <Card key={i} index={i} tone={isNow ? 'accent' : 'surface'} style={{ padding: Spacing.lg }}>
            <PressableScale
              onPress={() => setOpen(isOpen ? null : i)}
              accessibilityRole="button"
              accessibilityState={{ expanded: isOpen }}
              scaleTo={0.98}
              style={styles.weekRow}>
              <View style={[styles.badge, { backgroundColor: complete ? c.primary : isNow ? c.surface : c.background }]}>
                {complete ? (
                  <Icon name="check" size={18} color={c.onPrimary} />
                ) : (
                  <AppText weight="medium">{i + 1}</AppText>
                )}
              </View>
              <View style={{ flex: 1, minWidth: 0 }}>
                <AppText variant="caption">
                  {short(start)} – {short(addDays(start, 6))}
                  {isNow ? ` · ${t('this_week')}` : ''}
                </AppText>
                <AppText weight="medium" numberOfLines={isOpen ? undefined : 1}>
                  {w.title}
                </AppText>
              </View>
              <AppText variant="label" muted>
                {n}/{ids.length}
              </AppText>
              <View style={{ transform: [{ rotate: isOpen ? '180deg' : '0deg' }] }}>
                <Icon name="chevronDown" size={18} color={c.textSecondary} />
              </View>
            </PressableScale>
            <View style={{ marginTop: Spacing.md }}>
              <ProgressBar value={n / ids.length} height={6} track={isNow ? c.surface : c.surfaceMuted} />
            </View>
            {isOpen ? (
              <View style={{ marginTop: Spacing.sm }}>
                <Chip label={t('target', { t: w.target })} tone={isNow ? 'surface' : 'accent'} style={{ marginVertical: Spacing.sm }} />
                {w.tasks.map((t, j) => (
                  <CheckRow
                    key={ids[j]}
                    title={t}
                    checked={!!done[ids[j]]}
                    onToggle={() => toggle.mutate({ id: ids[j], done: !done[ids[j]] })}
                    last={j === w.tasks.length - 1}
                  />
                ))}
              </View>
            ) : null}
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.sm, marginBottom: 6 },
  weekRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  badge: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
});
