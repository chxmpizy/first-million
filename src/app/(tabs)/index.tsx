import { router } from 'expo-router';
import { useMemo, useState } from 'react';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';

import { CATEGORY_ICON, categoryLabel, TaskItem } from '@/components/task-item';
import {
  AppText,
  Card,
  Chip,
  Icon,
  IconButton,
  PressableScale,
  ProgressBar,
  QueryState,
  Screen,
  SectionTitle,
} from '@/components/ui';
import { CategoryColors, Radius, Spacing } from '@/constants/theme';
import type { Category } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { useAuth } from '@/lib/auth';
import { addDays, parseDay, toDay } from '@/lib/date';
import { formatMinutes, useI18n, type TKey } from '@/lib/i18n';
import { useCoachReviews, useDeleteTask, useHabitLogs, useSettings, useTasks, useToggleHabit } from '@/lib/queries';
import { durationMin, occursOn, partOf, sortTasks, toMinutes, type DayPart, type Task } from '@/lib/tasks';

const HISTORY_DAYS = 21;
const PARTS: DayPart[] = ['morning', 'afternoon', 'evening', 'anytime'];

function greetingKey(h: number): TKey {
  if (h < 11) return 'greet_morning';
  if (h < 17) return 'greet_afternoon';
  return 'greet_evening';
}

export default function TodayScreen() {
  const c = useTheme();
  const { t, lang, short, weekday } = useI18n();
  const { session } = useAuth();

  const now = new Date();
  const today = toDay(now);
  const nowMin = now.getHours() * 60 + now.getMinutes();
  const since = toDay(addDays(now, -(HISTORY_DAYS - 1)));
  const history = Array.from({ length: HISTORY_DAYS }, (_, i) => toDay(addDays(now, i - (HISTORY_DAYS - 1))));

  // this week, Monday to Sunday
  const monday = addDays(now, -((now.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  const [selected, setSelected] = useState(today);
  const [filter, setFilter] = useState<Category | 'all'>('all');

  const tasks = useTasks();
  const settings = useSettings();
  const logs = useHabitLogs(since);
  const toggle = useToggleHabit(since);
  const del = useDeleteTask();
  const done = logs.data ?? new Set<string>();
  const all = useMemo(() => [...(tasks.data ?? [])].sort(sortTasks), [tasks.data]);

  const isDone = (day: string, task: Task) => done.has(`${day}_${task.id}`);
  const onDay = (day: string) => all.filter((x) => occursOn(x, day));

  const dayTasks = onDay(selected);
  const doneCount = dayTasks.filter((x) => isDone(selected, x)).length;
  const focusMin = dayTasks
    .filter((x) => (x.category === 'deep' || x.category === 'work') && isDone(selected, x))
    .reduce((n, x) => n + durationMin(x), 0);
  const categories = [...new Set(dayTasks.map((x) => x.category))];
  const visible = filter === 'all' ? dayTasks : dayTasks.filter((x) => x.category === filter);

  // which task is happening now / next (today only)
  let nowId: string | undefined;
  let nextId: string | undefined;
  if (selected === today) {
    for (const x of dayTasks) {
      if (!x.start_time || isDone(today, x)) continue;
      const s = toMinutes(x.start_time);
      const e = x.end_time ? toMinutes(x.end_time) : s + 15;
      if (s <= nowMin && nowMin < e && !nowId) nowId = x.id;
      else if (s > nowMin && !nextId) nextId = x.id;
    }
  }

  // completion per day for the chart
  const bars = history.map((d) => {
    const list = onDay(d);
    return { day: d, ratio: list.length ? list.filter((x) => isDone(d, x)).length / list.length : 0 };
  });
  const rate = bars.reduce((n, b) => n + b.ratio, 0) / bars.length;

  // consecutive days with a client task AND a deep/work task done (today doesn't break it yet)
  let streak = 0;
  for (let i = history.length - 1; i >= 0; i--) {
    const d = history[i];
    const list = onDay(d).filter((x) => isDone(d, x));
    const ok = list.some((x) => x.category === 'client') && list.some((x) => x.category === 'deep' || x.category === 'work');
    if (ok) streak++;
    else if (i !== history.length - 1) break;
  }

  function confirmDelete(task: Task) {
    const go = () => del.mutate(task.id);
    if (Platform.OS === 'web') {
      if (window.confirm(`${t('delete_task_q')}\n${task.title}`)) go();
      return;
    }
    Alert.alert(t('delete_task_q'), `${task.title}\n${t('delete_task_body')}`, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: go },
    ]);
  }

  const addTask = () => router.push({ pathname: '/task', params: { day: selected } });
  const isToday = selected === today;
  const initial = (session?.user.email ?? 'F').charAt(0).toUpperCase();

  return (
    <Screen
      header={
        <View style={{ marginBottom: Spacing.xl }}>
          <View style={styles.topRow}>
            <View style={[styles.avatar, { backgroundColor: c.accent }]}>
              <AppText variant="heading" color={c.onAccent}>
                {initial}
              </AppText>
            </View>
            <View style={{ flex: 1 }}>
              <AppText variant="caption">{t(greetingKey(now.getHours()))}</AppText>
              <AppText weight="medium">{t('tagline')}</AppText>
            </View>
            <IconButton icon="plus" label={t('add_task')} tone="primary" onPress={addTask} />
          </View>
          <AppText variant="display" style={{ marginTop: Spacing.xl }}>
            {t('headline_1')}
            {'\n'}
            <AppText variant="display" muted>
              {t('headline_2')}
            </AppText>
          </AppText>
        </View>
      }>
      {/* day picker */}
      <View style={styles.week}>
        {week.map((d) => {
          const key = toDay(d);
          const on = key === selected;
          const future = key > today;
          const list = onDay(key);
          const complete = list.length > 0 && list.every((x) => isDone(key, x));
          return (
            <PressableScale
              key={key}
              haptic
              scaleTo={0.92}
              accessibilityRole="button"
              accessibilityState={{ selected: on }}
              accessibilityLabel={short(d)}
              onPress={() => setSelected(key)}
              style={[styles.day, { backgroundColor: on ? c.primary : c.surface, opacity: future && !on ? 0.6 : 1 }]}>
              <AppText variant="caption" color={on ? c.onPrimary : c.textSecondary}>
                {weekday(d)}
              </AppText>
              <AppText variant="heading" color={on ? c.onPrimary : c.text}>
                {d.getDate()}
              </AppText>
              <View
                style={[
                  styles.dot,
                  { backgroundColor: complete ? c.accent : key === today && !on ? c.text : 'transparent' },
                ]}
              />
            </PressableScale>
          );
        })}
      </View>

      {/* two summary tiles */}
      <View style={styles.tiles}>
        <Card style={styles.tile} index={1}>
          <View style={[styles.tileIcon, { backgroundColor: c.background }]}>
            <Icon name="check" size={18} />
          </View>
          <AppText variant="caption" style={{ marginTop: Spacing.md }}>
            {isToday ? t('done_today') : t('done_on', { date: short(parseDay(selected)) })}
          </AppText>
          <AppText variant="title">
            {doneCount}
            <AppText variant="body" muted>
              {' '}/ {dayTasks.length}
            </AppText>
          </AppText>
          <View style={{ marginTop: Spacing.sm }}>
            <ProgressBar value={dayTasks.length ? doneCount / dayTasks.length : 0} height={6} />
          </View>
        </Card>
        <Card style={styles.tile} tone="accent" index={2}>
          <View style={[styles.tileIcon, { backgroundColor: c.surface }]}>
            <Icon name="clock" size={18} />
          </View>
          <AppText variant="caption" style={{ marginTop: Spacing.md }}>
            {t('focus_time')}
          </AppText>
          <AppText variant="title" numberOfLines={1} adjustsFontSizeToFit>
            {formatMinutes(focusMin, lang)}
          </AppText>
          <AppText variant="caption">
            {t('cat_deep')} + {t('cat_work').toLowerCase()}
          </AppText>
        </Card>
      </View>

      {/* dark card: last 21 days */}
      <Card tone="inverse" index={3}>
        <View style={styles.cardHead}>
          <View style={{ flex: 1 }}>
            <AppText variant="heading" color={c.onInverse}>
              {t('overview', { n: HISTORY_DAYS })}
            </AppText>
            <AppText variant="caption" color={c.inverseMuted}>
              {t('overview_sub', { p: Math.round(rate * 100) })}
            </AppText>
          </View>
          <View style={{ alignItems: 'flex-end' }}>
            <AppText variant="title" color={c.onInverse}>
              {streak}
            </AppText>
            <AppText variant="caption" color={c.inverseMuted}>
              {t('streak')}
            </AppText>
          </View>
        </View>
        <View style={styles.bars}>
          {bars.map((b) => (
            <View key={b.day} style={[styles.barTrack, { backgroundColor: c.inverseSoft }]}>
              <View
                style={{
                  height: `${Math.max(b.ratio * 100, b.ratio > 0 ? 8 : 0)}%`,
                  borderRadius: 99,
                  backgroundColor: b.day === selected ? c.onInverse : c.accent,
                }}
              />
            </View>
          ))}
        </View>
        <View style={styles.barLabels}>
          <AppText variant="caption" color={c.inverseMuted}>
            {short(parseDay(history[0]))}
          </AppText>
          <AppText variant="caption" color={c.inverseMuted}>
            {short(now)}
          </AppText>
        </View>
      </Card>

      {/* AI weekly coach */}
      <CoachCard index={4} />

      {/* to-do list */}
      <SectionTitle
        title={isToday ? t('tasks_today') : t('tasks_on', { date: short(parseDay(selected)) })}
        right={<IconButton icon="plus" label={t('add_task')} size={40} onPress={addTask} />}
      />
      <QueryState loading={tasks.isLoading || logs.isLoading} error={tasks.error ?? logs.error} />

      {categories.length > 1 ? (
        <ScrollView
          horizontal
          showsHorizontalScrollIndicator={false}
          style={{ marginHorizontal: -Spacing.lg, marginBottom: Spacing.md }}
          contentContainerStyle={{ gap: Spacing.sm, paddingHorizontal: Spacing.lg }}>
          <Chip label={`${t('all')} ${dayTasks.length}`} selected={filter === 'all'} onPress={() => setFilter('all')} />
          {categories.map((cat) => (
            <PressableScale
              key={cat}
              haptic
              onPress={() => setFilter(filter === cat ? 'all' : cat)}
              accessibilityRole="button"
              accessibilityState={{ selected: filter === cat }}
              style={[styles.filter, { backgroundColor: filter === cat ? c.primary : c.surface }]}>
              <View style={[styles.filterDot, { backgroundColor: CategoryColors[cat] }]}>
                <Icon name={CATEGORY_ICON[cat]} size={11} color={c.onAccent} />
              </View>
              <AppText variant="label" color={filter === cat ? c.onPrimary : c.text}>
                {t(categoryLabel(cat))}
              </AppText>
            </PressableScale>
          ))}
        </ScrollView>
      ) : null}

      {!tasks.isLoading && visible.length === 0 ? (
        <Card tone="muted">
          <AppText muted>{t(filter === 'all' ? 'no_tasks' : 'no_tasks_filter')}</AppText>
        </Card>
      ) : null}

      {PARTS.map((part) => {
        const list = visible.filter((x) => partOf(x) === part);
        if (!list.length) return null;
        const n = list.filter((x) => isDone(selected, x)).length;
        return (
          <View key={part} style={{ marginBottom: Spacing.sm }}>
            <View style={styles.partHead}>
              <AppText variant="label" muted>
                {t(`part_${part}` as TKey)}
              </AppText>
              <View style={[styles.partLine, { backgroundColor: c.border }]} />
              <AppText variant="caption">
                {n}/{list.length}
              </AppText>
            </View>
            {list.map((x) => (
              <TaskItem
                key={x.id}
                task={x}
                checked={isDone(selected, x)}
                status={x.id === nowId ? 'now' : x.id === nextId ? 'next' : undefined}
                onToggle={() => !x.id.startsWith('tmp-') && toggle.mutate({ day: selected, habitId: x.id, done: !isDone(selected, x) })}
                onEdit={() => router.push({ pathname: '/task', params: { id: x.id } })}
                onDelete={() => confirmDelete(x)}
              />
            ))}
          </View>
        );
      })}

      <Card tone="muted" style={{ marginTop: Spacing.sm }}>
        <View style={styles.cardHead}>
          <Icon name="shield" size={20} />
          <AppText weight="semibold" style={{ flex: 1 }}>
            {t('min_title')}
          </AppText>
        </View>
        <AppText muted>{t('min_body')}</AppText>
        {settings.data && (settings.data.whyReasons.length || settings.data.whyNote) ? (
          <View style={[styles.why, { borderTopColor: c.border }]}>
            <AppText variant="caption">{t('remember_why')}</AppText>
            <AppText weight="medium">
              {[
                ...settings.data.whyReasons.map((r) => t(`why_${r}` as TKey)),
                settings.data.whyNote ? `“${settings.data.whyNote}”` : null,
              ]
                .filter(Boolean)
                .join(' · ')}
            </AppText>
          </View>
        ) : null}
      </Card>
    </Screen>
  );
}

/** Opens the weekly coach; shows the last verdict once there is one */
function CoachCard({ index }: { index: number }) {
  const c = useTheme();
  const { t, short } = useI18n();
  const reviews = useCoachReviews();
  const latest = reviews.data?.[0];
  return (
    <PressableScale accessibilityRole="button" haptic onPress={() => router.push('/coach')}>
      <Card tone="accent" index={index}>
        <View style={styles.cardHead}>
          <View style={[styles.tileIcon, { backgroundColor: c.accent }]}>
            <Icon name="sparkles" size={18} color={c.onAccent} />
          </View>
          <View style={{ flex: 1 }}>
            <AppText variant="heading">{t('coach_card_title')}</AppText>
            <AppText variant="caption">
              {latest
                ? t('coach_card_last', { date: short(new Date(latest.created_at)) })
                : t('coach_card_body')}
            </AppText>
          </View>
          {latest?.stats.savings ? (
            <Chip
              label={t(`pace_${latest.stats.savings.pace}` as TKey)}
              tone={latest.stats.savings.pace === 'on_track' ? 'success' : 'surface'}
            />
          ) : null}
        </View>
        {latest?.review.headline ? <AppText numberOfLines={2}>{latest.review.headline}</AppText> : null}
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  topRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  avatar: { width: 48, height: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center' },
  week: { flexDirection: 'row', gap: 6, marginBottom: Spacing.lg },
  day: { flex: 1, height: 78, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  dot: { width: 5, height: 5, borderRadius: 3, marginTop: 2 },
  tiles: { flexDirection: 'row', gap: Spacing.md },
  tile: { flex: 1, minWidth: 0 },
  tileIcon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
  cardHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.md },
  bars: { flexDirection: 'row', gap: 4, height: 64, alignItems: 'flex-end' },
  barTrack: { flex: 1, height: '100%', borderRadius: 99, justifyContent: 'flex-end', overflow: 'hidden' },
  barLabels: { flexDirection: 'row', justifyContent: 'space-between', marginTop: Spacing.sm },
  filter: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 6, paddingRight: 14, paddingVertical: 6, borderRadius: Radius.pill },
  filterDot: { width: 20, height: 20, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  partHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.sm, marginBottom: Spacing.sm, marginTop: Spacing.xs },
  why: { marginTop: Spacing.md, paddingTop: Spacing.md, borderTopWidth: StyleSheet.hairlineWidth },
  partLine: { flex: 1, height: StyleSheet.hairlineWidth },
});
