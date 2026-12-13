import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CATEGORY_ICON, categoryLabel } from '@/components/task-item';
import { AppText, Button, Card, Field, Icon, IconButton, PressableScale, Segmented } from '@/components/ui';
import { CategoryColors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { CATEGORIES, type Category } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { addDays, isValidDay, parseDay, toDay } from '@/lib/date';
import { useI18n } from '@/lib/i18n';
import { useDeleteTask, useSaveTask, useTasks } from '@/lib/queries';
import { TIME_RE, type Task } from '@/lib/tasks';

/** Shown Monday first; values are JS weekdays (0 = Sunday) */
const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];

function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

export default function TaskScreen() {
  const { id, day } = useLocalSearchParams<{ id?: string; day?: string }>();
  const tasks = useTasks();
  const existing = id ? tasks.data?.find((x) => x.id === id) : undefined;

  // wait for the task before filling in the form
  if (id && !existing) {
    return <Shell title="">{tasks.isLoading ? null : <Missing />}</Shell>;
  }
  return <TaskForm key={existing?.id ?? 'new'} existing={existing} defaultDay={day && isValidDay(day) ? day : toDay()} />;
}

function Missing() {
  const { t } = useI18n();
  return (
    <Card tone="muted">
      <AppText muted>{t('task_missing')}</AppText>
    </Card>
  );
}

function Shell({ title, children }: { title: string; children: React.ReactNode }) {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={{
          paddingTop: (Platform.OS === 'ios' ? Spacing.lg : insets.top + Spacing.lg),
          paddingBottom: insets.bottom + Spacing.xxl,
          paddingHorizontal: Spacing.lg,
        }}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <AppText variant="title" style={{ flex: 1 }}>
              {title}
            </AppText>
            <IconButton icon="close" label={t('cancel')} onPress={() => router.back()} />
          </View>
          {children}
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

function TaskForm({ existing, defaultDay }: { existing?: Task; defaultDay: string }) {
  const c = useTheme();
  const { t, weekday } = useI18n();
  const save = useSaveTask();
  const del = useDeleteTask();

  const [title, setTitle] = useState(existing?.title ?? '');
  const [note, setNote] = useState(existing?.note ?? '');
  const [start, setStart] = useState(existing?.start_time ?? '');
  const [end, setEnd] = useState(existing?.end_time ?? '');
  const [category, setCategory] = useState<Category>(existing?.category ?? 'work');
  const [mode, setMode] = useState<'weekly' | 'once'>(existing?.day ? 'once' : existing ? 'weekly' : 'once');
  const [days, setDays] = useState<number[]>(existing?.days.length ? existing.days : [parseDay(defaultDay).getDay()]);
  const [date, setDate] = useState(existing?.day ?? defaultDay);
  const [tried, setTried] = useState(false);

  // a Monday, used only to print weekday names
  const monday = addDays(new Date(2024, 0, 1), 0);
  const nameOf = (wd: number) => weekday(addDays(monday, (wd + 6) % 7));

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
  const show = (k: keyof typeof errors) => (tried || k !== 'title' ? errors[k] : null);

  function toggleDay(wd: number) {
    setDays((d) => (d.includes(wd) ? d.filter((x) => x !== wd) : [...d, wd].sort()));
  }

  function submit() {
    setTried(true);
    if (!valid) return;
    save.mutate(
      {
        id: existing?.id,
        title: title.trim(),
        note: note.trim(),
        start_time: start || null,
        end_time: end || null,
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
    <Shell title={existing ? t('edit_task') : t('new_task')}>
      <Card>
        <Label text={t('f_title')} />
        <Field value={title} onChangeText={setTitle} placeholder={t('f_title_ph')} maxLength={200} autoFocus={!existing} />
        <Error text={show('title')} />

        <Label text={t('f_note')} top />
        <Field
          value={note}
          onChangeText={setNote}
          placeholder={t('f_note_ph')}
          multiline
          maxLength={2000}
          style={{ minHeight: 110, paddingTop: 14, textAlignVertical: 'top' }}
        />
      </Card>

      <Card index={1}>
        <Label text={t('f_category')} />
        <View style={styles.wrap}>
          {CATEGORIES.map((cat) => {
            const on = cat === category;
            return (
              <PressableScale
                key={cat}
                haptic
                onPress={() => setCategory(cat)}
                accessibilityRole="radio"
                accessibilityState={{ selected: on }}
                style={[styles.cat, { backgroundColor: on ? c.primary : c.background }]}>
                <View style={[styles.catDot, { backgroundColor: CategoryColors[cat] }]}>
                  <Icon name={CATEGORY_ICON[cat]} size={12} color={c.onAccent} />
                </View>
                <AppText variant="label" color={on ? c.onPrimary : c.text}>
                  {t(categoryLabel(cat))}
                </AppText>
              </PressableScale>
            );
          })}
        </View>

        <Label text={t('f_time')} top />
        <View style={styles.timeRow}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Field
              value={start}
              onChangeText={setStart}
              placeholder={`${t('f_start')} 06:15`}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              autoCorrect={false}
            />
            <Error text={show('start')} />
          </View>
          <AppText muted style={{ marginTop: 14 }}>
            –
          </AppText>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Field
              value={end}
              onChangeText={setEnd}
              placeholder={`${t('f_end')} 07:45`}
              keyboardType="numbers-and-punctuation"
              maxLength={5}
              autoCorrect={false}
            />
            <Error text={show('end')} />
          </View>
        </View>
        <AppText variant="caption" style={{ marginTop: 6 }}>
          {t('f_time_hint')}
        </AppText>
      </Card>

      <Card index={2}>
        <Label text={t('f_repeat')} />
        <Segmented
          options={[
            { value: 'once', label: t('repeat_once') },
            { value: 'weekly', label: t('repeat_weekly') },
          ]}
          value={mode}
          onChange={setMode}
        />
        {mode === 'weekly' ? (
          <>
            <View style={[styles.days, { marginTop: Spacing.md }]}>
              {WEEK_ORDER.map((wd) => {
                const on = days.includes(wd);
                return (
                  <PressableScale
                    key={wd}
                    haptic
                    scaleTo={0.9}
                    onPress={() => toggleDay(wd)}
                    accessibilityRole="checkbox"
                    accessibilityState={{ checked: on }}
                    style={[styles.dayBtn, { backgroundColor: on ? c.primary : c.background }]}>
                    <AppText variant="label" color={on ? c.onPrimary : c.textSecondary}>
                      {nameOf(wd)}
                    </AppText>
                  </PressableScale>
                );
              })}
            </View>
            <View style={[styles.wrap, { marginTop: Spacing.sm }]}>
              <QuickPick label={t('every_day')} onPress={() => setDays([0, 1, 2, 3, 4, 5, 6])} />
              <QuickPick label={t('weekdays')} onPress={() => setDays([1, 2, 3, 4, 5])} />
            </View>
            <Error text={show('days')} />
          </>
        ) : (
          <View style={{ marginTop: Spacing.md }}>
            <Field value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" autoCorrect={false} maxLength={10} />
            <Error text={show('date')} />
          </View>
        )}
      </Card>

      <View style={{ gap: Spacing.sm, marginTop: Spacing.sm }}>
        <Button label={t('save')} icon="check" onPress={submit} disabled={tried && !valid} />
        {existing ? <Button label={t('delete_task')} kind="danger" icon="trash" onPress={remove} /> : null}
      </View>
    </Shell>
  );
}

function Label({ text, top }: { text: string; top?: boolean }) {
  return (
    <AppText variant="label" muted style={{ marginBottom: Spacing.sm, marginTop: top ? Spacing.lg : 0 }}>
      {text}
    </AppText>
  );
}

function Error({ text }: { text: string | null }) {
  const c = useTheme();
  if (!text) return null;
  return (
    <AppText variant="caption" color={c.danger} style={{ marginTop: 4 }}>
      {text}
    </AppText>
  );
}

function QuickPick({ label, onPress }: { label: string; onPress: () => void }) {
  const c = useTheme();
  return (
    <PressableScale haptic onPress={onPress} accessibilityRole="button" style={[styles.quick, { borderColor: c.border }]}>
      <AppText variant="label" muted>
        {label}
      </AppText>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.lg },
  wrap: { flexDirection: 'row', flexWrap: 'wrap', gap: Spacing.sm },
  cat: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingLeft: 6, paddingRight: 14, paddingVertical: 6, borderRadius: Radius.pill },
  catDot: { width: 22, height: 22, borderRadius: 11, alignItems: 'center', justifyContent: 'center' },
  timeRow: { flexDirection: 'row', gap: Spacing.sm, alignItems: 'flex-start' },
  days: { flexDirection: 'row', gap: 6 },
  dayBtn: { flex: 1, height: 44, borderRadius: Radius.pill, alignItems: 'center', justifyContent: 'center' },
  quick: { borderWidth: 1, borderRadius: Radius.pill, paddingHorizontal: 14, paddingVertical: 6 },
});
