import { router } from 'expo-router';
import { Alert, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { CategoryBadge, categoryLabel } from '@/components/task-item';
import { AppText, Button, Card, Chip, Icon, IconButton, PressableScale, QueryState, SectionTitle, Stat } from '@/components/ui';
import { MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { addDays, baht, toDay } from '@/lib/date';
import { useI18n, type TKey } from '@/lib/i18n';
import {
  COACH_WEEKLY_LIMIT,
  CoachError,
  useCoachReviews,
  useRequestCoachReview,
  useSaveTask,
  useTasks,
  type CoachReview,
  type CoachSuggestion,
} from '@/lib/queries';

const WEEK_MS = 7 * 86_400_000;

function notify(title: string, message: string) {
  if (Platform.OS === 'web') window.alert(`${title}\n${message}`);
  else Alert.alert(title, message);
}

export default function CoachScreen() {
  const c = useTheme();
  const { t, lang, long } = useI18n();
  const insets = useSafeAreaInsets();
  const reviews = useCoachReviews();
  const request = useRequestCoachReview();

  const list = reviews.data ?? [];
  const latest = list[0];
  // reviews used in the last 7 days (the server has the final say)
  const used = list.filter((r) => Date.now() - Date.parse(r.created_at) < WEEK_MS);
  const left = Math.max(0, COACH_WEEKLY_LIMIT - used.length);
  const nextAt = used.length ? new Date(Date.parse(used[used.length - 1].created_at) + WEEK_MS) : null;

  function ask() {
    request.mutate(lang, {
      onError: (e) => {
        const err = e instanceof CoachError ? e : new CoachError('network', e.message);
        const msg =
          err.code === 'limit_reached'
            ? t('coach_err_limit', { date: err.nextAt ? long(new Date(err.nextAt)) : '' })
            : err.code === 'server_not_configured' || err.code === 'db_error'
              ? t('coach_err_setup', { e: err.message })
              : err.code === 'busy'
                ? t('coach_err_busy')
                : err.code === 'refused'
                  ? t('coach_err_refused')
                  : t('coach_err', { e: err.message });
        notify(t('coach'), msg);
      },
    });
  }

  return (
    <View style={{ flex: 1, backgroundColor: c.background }}>
      <ScrollView
        contentContainerStyle={{
          paddingTop: Platform.OS === 'ios' ? Spacing.lg : insets.top + Spacing.lg,
          paddingBottom: insets.bottom + Spacing.xxl,
          paddingHorizontal: Spacing.lg,
        }}>
        <View style={styles.inner}>
          <View style={styles.header}>
            <AppText variant="title" style={{ flex: 1 }}>
              {t('coach')}
            </AppText>
            <IconButton icon="close" label={t('close')} onPress={() => router.back()} />
          </View>

          <QueryState loading={reviews.isLoading} error={reviews.error} />

          {!reviews.isLoading && !reviews.error && !latest ? (
            <Card tone="accent">
              <Icon name="sparkles" size={26} color={c.onAccent} />
              <AppText style={{ marginTop: Spacing.md }}>{t('coach_intro')}</AppText>
            </Card>
          ) : null}

          {latest ? <ReviewView review={latest} /> : null}

          {!reviews.isLoading && !reviews.error ? (
            <View style={{ marginTop: Spacing.md, gap: Spacing.sm }}>
              <Button
                label={request.isPending ? t('coach_thinking') : latest ? t('coach_new') : t('coach_get')}
                icon="sparkles"
                kind={latest ? 'secondary' : 'primary'}
                loading={request.isPending}
                disabled={left === 0}
                onPress={ask}
              />
              <AppText variant="caption" style={{ textAlign: 'center' }}>
                {left === 0 && nextAt
                  ? t('coach_none_left', { date: long(nextAt) })
                  : t('coach_left', { n: left, t: COACH_WEEKLY_LIMIT })}
              </AppText>
            </View>
          ) : null}

          <AppText variant="caption" style={{ marginTop: Spacing.xl, textAlign: 'center' }}>
            {t('coach_disclaimer')}
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}

function ReviewView({ review }: { review: CoachReview }) {
  const c = useTheme();
  const { t, lang, long } = useI18n();
  const { headline, summary, wins, focus, suggestions } = review.review;
  const s = review.stats.savings;
  const todos = review.stats.todos_last_7_days;

  return (
    <>
      <Card tone="inverse">
        <View style={styles.row}>
          {s ? <Chip label={t(`pace_${s.pace}` as TKey)} tone={s.pace === 'on_track' ? 'success' : 'inverse'} /> : null}
          <AppText variant="caption" color={c.inverseMuted} style={{ flex: 1, textAlign: 'right' }}>
            {t('coach_reviewed', { date: long(new Date(review.created_at)) })}
          </AppText>
        </View>
        <AppText variant="heading" color={c.onInverse} style={{ marginTop: Spacing.md }}>
          {headline}
        </AppText>
        <AppText color={c.inverseMuted} style={{ marginTop: Spacing.sm }}>
          {summary}
        </AppText>
        {s ? (
          <View style={[styles.row, { marginTop: Spacing.lg }]}>
            <Stat label={t('coach_saved')} value={baht(s.now_baht)} color={c.onInverse} sub={c.inverseMuted} />
            <Stat label={t('coach_need')} value={baht(s.needed_per_month_baht)} color={c.onInverse} sub={c.inverseMuted} />
            <Stat
              label={t('coach_actual')}
              value={s.actual_per_month_baht === null ? '–' : baht(s.actual_per_month_baht)}
              color={c.onInverse}
              sub={c.inverseMuted}
            />
            {todos && todos.percent !== null ? (
              <Stat label={t('coach_done')} value={`${todos.percent}%`} color={c.onInverse} sub={c.inverseMuted} />
            ) : null}
          </View>
        ) : null}
      </Card>

      {review.lang !== lang ? (
        <Card tone="muted">
          <AppText variant="caption">{t('coach_old_lang')}</AppText>
        </Card>
      ) : null}

      {wins.length ? (
        <Card>
          <AppText variant="label" muted>
            {t('coach_wins')}
          </AppText>
          {wins.map((w, i) => (
            <View key={i} style={[styles.row, { marginTop: Spacing.sm, alignItems: 'flex-start' }]}>
              <Icon name="check" size={16} color={c.success} />
              <AppText style={{ flex: 1 }}>{w}</AppText>
            </View>
          ))}
        </Card>
      ) : null}

      {focus ? (
        <Card tone="accent">
          <AppText variant="label" color={c.onAccent}>
            {t('coach_focus')}
          </AppText>
          <AppText variant="heading" style={{ marginTop: Spacing.xs }}>
            {focus}
          </AppText>
        </Card>
      ) : null}

      {suggestions.length ? <SectionTitle title={t('coach_suggestions')} /> : null}
      {suggestions.map((sug, i) => (
        <SuggestionCard key={`${review.id}-${i}`} s={sug} index={i} />
      ))}
    </>
  );
}

function SuggestionCard({ s, index }: { s: CoachSuggestion; index: number }) {
  const c = useTheme();
  const { t, weekday } = useI18n();
  const tasks = useTasks();
  const save = useSaveTask();
  // already on the list (by title), so the button stays "Added" after reopening
  const added = !!tasks.data?.some((x) => x.title.trim() === s.title.trim());

  // a Monday, used only to print weekday names, shown Monday first
  const monday = new Date(2024, 0, 1);
  const repeat = s.days.length
    ? [...s.days]
        .sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7))
        .map((wd) => weekday(addDays(monday, (wd + 6) % 7)))
        .join(' · ')
    : t('coach_once');
  const steps = s.note.split('\n').map((x) => x.trim()).filter(Boolean);

  function add() {
    if (added) return;
    save.mutate(
      {
        title: s.title,
        note: s.note,
        start_time: null,
        end_time: null,
        category: s.category,
        days: s.days,
        day: s.days.length ? null : toDay(),
      },
      { onError: (e) => notify(t('save_failed'), e.message) },
    );
  }

  return (
    <Card index={index}>
      <View style={[styles.row, { alignItems: 'flex-start' }]}>
        <CategoryBadge category={s.category} size={32} />
        <View style={{ flex: 1 }}>
          <AppText variant="heading">{s.title}</AppText>
          <AppText variant="caption">
            {t(categoryLabel(s.category))} · {repeat}
          </AppText>
        </View>
      </View>
      {s.reason ? (
        <AppText muted style={{ marginTop: Spacing.md }}>
          {s.reason}
        </AppText>
      ) : null}
      {steps.length ? (
        <View style={{ marginTop: Spacing.sm, gap: 2 }}>
          {steps.map((x, i) => (
            <AppText key={i} variant="caption" color={c.text}>
              {i + 1}. {x}
            </AppText>
          ))}
        </View>
      ) : null}
      <PressableScale
        accessibilityRole="button"
        accessibilityState={{ disabled: added }}
        onPress={add}
        haptic
        style={[styles.add, { backgroundColor: added ? c.successSoft : c.primary }]}>
        <Icon name={added ? 'check' : 'plus'} size={16} color={added ? c.success : c.onPrimary} />
        <AppText variant="label" color={added ? c.success : c.onPrimary}>
          {added ? t('coach_added') : t('coach_add')}
        </AppText>
      </PressableScale>
    </Card>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.xl },
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  add: {
    marginTop: Spacing.lg,
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: Radius.pill,
  },
});
