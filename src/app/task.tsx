/**
 * Task screen (modal): add a new to-do or edit one.
 *
 * Sections, top to bottom (components in src/components/task/):
 *   TaskShell           modal frame with title + close button
 *   1. DetailsCard      title, note
 *   2. CategoryTimeCard category pills, start – end time
 *   3. RepeatCard       once (date) or weekly (weekdays)
 *   4. Save / Delete buttons
 *
 * The form state and validation live in TaskForm below.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, Platform, View } from 'react-native';

import { CategoryTimeCard, DetailsCard, MissingTaskCard, RemindCard, RepeatCard, TaskShell, type RepeatMode } from '@/components/task';
import { Button } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { isValidDay, parseDay, toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { useGoals } from '@/lib/plan-queries';
import { useDeleteTask, useSaveTask, useTasks } from '@/lib/queries';
import { ensureNotificationPermission } from '@/lib/reminders';
import { TIME_RE, snapHalfHour, toMinutes, type Category, type Task } from '@/lib/tasks';
import { fromMin } from '@shared/slots';

export default function TaskScreen() {
  const { id, day } = useLocalSearchParams<{ id?: string; day?: string }>();
  const tasks = useTasks();
  const existing = id ? tasks.data?.find((x) => x.id === id) : undefined;

  // wait for the task before filling in the form
  if (id && !existing) {
    return <TaskShell title="">{tasks.isLoading ? null : <MissingTaskCard />}</TaskShell>;
  }
  return <TaskForm key={existing?.id ?? 'new'} existing={existing} defaultDay={day && isValidDay(day) ? day : toDay()} />;
}

function TaskForm({ existing, defaultDay }: { existing?: Task; defaultDay: string }) {
  const { t } = useI18n();
  const save = useSaveTask();
  const del = useDeleteTask();
  const goals = useGoals();

  const [title, setTitle] = useState(existing?.title ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [start, setStart] = useState(existing?.start_time ?? '');
  const [end, setEnd] = useState(existing?.end_time ?? '');
  const [category, setCategory] = useState<Category>(existing?.category ?? 'work');
  const [mode, setMode] = useState<RepeatMode>(existing?.day ? 'once' : existing ? 'weekly' : 'once');
  const [days, setDays] = useState<number[]>(existing?.days.length ? existing.days : [parseDay(defaultDay).getDay()]);
  const [date, setDate] = useState(existing?.day ?? defaultDay);
  const [remind, setRemind] = useState(existing?.remind ?? false);
  const [tried, setTried] = useState(false);

  const errors = {
    title: title.trim() ? null : t('err_title'),
    start: start && !TIME_RE.test(start) ? t('err_time') : null,
    end:
      end && !TIME_RE.test(end)
        ? t('err_time')
        : end && !start
          ? t('err_end_only')
          : end && start && TIME_RE.test(start) && end <= start
            ? t('err_end')
            : null,
    days: mode === 'weekly' && days.length === 0 ? t('err_days') : null,
    date: mode === 'once' && !isValidDay(date) ? t('err_date') : null,
  };
  const valid = Object.values(errors).every((e) => !e);
  // the title error waits until Save is pressed; the others show while typing
  const show = (k: keyof typeof errors) => (tried || k !== 'title' ? errors[k] : null);

  function submit() {
    setTried(true);
    if (!valid) return;
    // times sit on :00 / :30
    const s = start ? snapHalfHour(start) : null;
    let e = end ? snapHalfHour(end) : null;
    if (s && e && e <= s) e = toMinutes(s) + 30 <= 23 * 60 + 59 ? fromMin(toMinutes(s) + 30) : '23:59';
    save.mutate(
      {
        id: existing?.id,
        title: title.trim(),
        note: note.trim(),
        start_time: s,
        end_time: e,
        remind: !!s && remind,
        category,
        days: mode === 'weekly' ? days : [],
        day: mode === 'once' ? date : null,
      },
      { onError: (e) => notify(t('save_failed'), e.message) },
    );
    // optimistic: the list updates right away
    router.back();
  }

  function remove() {
    if (!existing) return;
    const go = () => {
      del.mutate(existing.id);
      router.back();
    };
    if (Platform.OS === 'web') {
      if (window.confirm(`${t('delete_task_q')}\n${t('delete_task_body')}`)) go();
      return;
    }
    Alert.alert(t('delete_task_q'), t('delete_task_body'), [
      { text: t('cancel'), style: 'cancel' },
      { text: t('delete'), style: 'destructive', onPress: go },
    ]);
  }

  return (
    <TaskShell title={existing ? t('edit_task') : t('new_task')}>
      <DetailsCard
        title={title}
        note={note}
        titleError={show('title')}
        autoFocus={!existing}
        onTitle={setTitle}
        onNote={setNote}
      />

      <CategoryTimeCard
        category={category}
        start={start}
        end={end}
        startError={show('start')}
        endError={show('end')}
        onCategory={setCategory}
        onStart={setStart}
        onEnd={setEnd}
      />

      <RemindCard
        remind={remind}
        hasTime={!!start && TIME_RE.test(start)}
        goalTitle={existing?.period_goal_id ? (goals.data?.find((g) => g.id === existing.period_goal_id)?.title ?? null) : null}
        onRemind={(on) => {
          setRemind(on);
          if (on) ensureNotificationPermission();
        }}
      />

      <RepeatCard
        mode={mode}
        days={days}
        date={date}
        daysError={show('days')}
        dateError={show('date')}
        onMode={setMode}
        onDays={setDays}
        onDate={setDate}
      />

      <View style={{ gap: Spacing.sm, marginTop: Spacing.sm }}>
        <Button label={t('save')} icon="check" onPress={submit} disabled={tried && !valid} />
        {existing ? <Button label={t('delete_task')} kind="danger" icon="trash" onPress={remove} /> : null}
      </View>
    </TaskShell>
  );
}
