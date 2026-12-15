/**
 * Today tab: the daily to-do screen.
 *
 * Sections, top to bottom (components in src/components/today/):
 *   1. TodayHeader     avatar, greeting, "+" button, headline
 *   2. WeekDayPicker   Mon–Sun pills to choose the day
 *   3. SummaryTiles    tasks done + focus time for that day
 *   4. HistoryCard     dark card: last 21 days bar chart + streak
 *   5. AutoReview      asks the coach for the weekly review when due, then a "ready" banner to /coach
 *   6. CoachCard       opens the AI weekly coach
 *   7. "Tasks" title   with a "+" button
 *   8. SlotList        the day as 30-minute slots with a Now card, then untimed tasks
 *   9. MinimumDayCard  the "minimum day" rule + your reasons
 *
 * This file only loads data and works out the numbers; the components just draw them.
 */
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { Alert, Platform } from 'react-native';

import {
  AutoReview,
  CoachCard,
  HistoryCard,
  MinimumDayCard,
  SummaryTiles,
  SlotList,
  TodayHeader,
  WeekDayPicker,
} from '@/components/today';
import { IconButton, QueryState, Screen, SectionTitle } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { addDays, parseDay, toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { usePeriodMap } from '@/lib/plan-queries';
import { useDeleteTask, useHabitLogs, useSaveTask, useSettings, useTasks, useToggleHabit } from '@/lib/queries';
import { durationMin, occursOn, pullNextIn, sortTasks, todayDate, todaySlots, type Task } from '@/lib/tasks';

const HISTORY_DAYS = 21;

export default function TodayScreen() {
  const { t, short } = useI18n();
  const { session } = useAuth();

  // re-render every minute so the Now card follows the clock
  const [, setTick] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setTick((n) => n + 1), 60_000);
    return () => clearInterval(id);
  }, []);

  const settings = useSettings();
  const now = new Date();
  const daySettings = settings.data ?? { wake: '07:00', bed: '23:00', workBlocks: [] };
  // after midnight but before bed (wake 08:00, bed 01:00 at 00:30) the user's day is still yesterday
  const today = todayDate(now, daySettings);
  const afterMidnight = today !== toDay(now);
  const base = parseDay(today);
  const since = toDay(addDays(base, -(HISTORY_DAYS - 1)));
  const history = Array.from({ length: HISTORY_DAYS }, (_, i) => toDay(addDays(base, i - (HISTORY_DAYS - 1))));

  // this week, Monday to Sunday
  const monday = addDays(base, -((base.getDay() + 6) % 7));
  const week = Array.from({ length: 7 }, (_, i) => addDays(monday, i));
  // null = follow today (it moves with the clock and once settings load)
  const [picked, setSelected] = useState<string | null>(null);
  const selected = picked ?? today;

  const tasks = useTasks();
  const periodMap = usePeriodMap();
  const logs = useHabitLogs(since);
  const toggle = useToggleHabit(since);
  const del = useDeleteTask();
  const save = useSaveTask();
  const done = logs.data ?? new Set<string>();
  const all = useMemo(() => [...(tasks.data ?? [])].sort(sortTasks), [tasks.data]);

  const isDone = (day: string, task: Task) => done.has(`${day}_${task.id}`);
  const onDay = (day: string) => all.filter((x) => occursOn(x, day, periodMap));

  const dayTasks = onDay(selected);
  const doneCount = dayTasks.filter((x) => isDone(selected, x)).length;
  const focusMin = dayTasks
    .filter((x) => (x.category === 'deep' || x.category === 'work') && isDone(selected, x))
    .reduce((n, x) => n + durationMin(x), 0);
  const isTodaySel = selected === today;
  const { slots, nowIndex } = todaySlots({
    day: selected,
    now,
    settings: daySettings,
    tasks: dayTasks,
    periods: periodMap,
  });
  const untimed = dayTasks.filter((x) => !x.start_time || !x.end_time);
  // pulling works on clock times within one calendar day, so not in the after-midnight part of a day
  const pull = isTodaySel && !afterMidnight ? pullNextIn(dayTasks, now, (x) => isDone(selected, x)) : null;
  const onPull = () => {
    const task = pull && dayTasks.find((x) => x.id === pull.id);
    if (!pull || !task) return;
    const { id, title, note, category, days, day, remind, source, period_id, period_goal_id } = task;
    save.mutate({ id, title, note, category, days, day, remind, source, period_id, period_goal_id, start_time: pull.start_time, end_time: pull.end_time });
  };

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
    <Screen header={<TodayHeader initial={initial} hour={now.getHours()} onAdd={addTask} />}>
      <WeekDayPicker
        week={week}
        selected={selected}
        today={today}
        onSelect={setSelected}
        isComplete={(day) => {
          const list = onDay(day);
          return list.length > 0 && list.every((x) => isDone(day, x));
        }}
      />

      <SummaryTiles selected={selected} isToday={isToday} doneCount={doneCount} total={dayTasks.length} focusMin={focusMin} />

      <HistoryCard bars={bars} rate={rate} streak={streak} selected={selected} from={parseDay(history[0])} to={base} />

      <AutoReview />
      <CoachCard index={4} />

      <SectionTitle
        title={isToday ? t('tasks_today') : t('tasks_on', { date: short(parseDay(selected)) })}
        right={<IconButton icon="plus" label={t('add_task')} size={40} onPress={addTask} />}
      />
      <QueryState loading={tasks.isLoading || logs.isLoading} error={tasks.error ?? logs.error} />

      <SlotList
        slots={slots}
        nowIndex={nowIndex}
        tasks={dayTasks}
        untimed={untimed}
        blocks={settings.data?.workBlocks ?? []}
        weekday={parseDay(selected).getDay()}
        isDone={(x) => isDone(selected, x)}
        canPull={!!pull}
        onPull={onPull}
        onToggle={(x) => !x.id.startsWith('tmp-') && toggle.mutate({ day: selected, habitId: x.id, done: !isDone(selected, x) })}
        onEdit={(x) => router.push({ pathname: '/task', params: { id: x.id } })}
        onDelete={confirmDelete}
      />

      <MinimumDayCard settings={settings.data} />
    </Screen>
  );
}
