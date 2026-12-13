/**
 * Coach screen (modal): the AI weekly review.
 *
 * Sections, top to bottom (components in src/components/coach/):
 *   1. Title + close button
 *   2. CoachIntroCard     before the first review only
 *   3. ReviewView         the latest review:
 *        ReviewSummaryCard → WinsCard → FocusCard → SuggestionCard × N
 *   4. AskCoachButton     ask for a new review (3 per 7 days)
 *   5. Disclaimer
 */
import { router } from 'expo-router';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AskCoachButton, CoachIntroCard, ReviewView } from '@/components/coach';
import { AppText, IconButton, QueryState } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import { COACH_WEEKLY_LIMIT, CoachError, useCoachReviews, useRequestCoachReview } from '@/lib/queries';

const WEEK_MS = 7 * 86_400_000;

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
  const ready = !reviews.isLoading && !reviews.error;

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

          {ready && !latest ? <CoachIntroCard /> : null}

          {latest ? <ReviewView review={latest} /> : null}

          {ready ? (
            <AskCoachButton hasReview={!!latest} pending={request.isPending} left={left} nextAt={nextAt} onPress={ask} />
          ) : null}

          <AppText variant="caption" style={{ marginTop: Spacing.xl, textAlign: 'center' }}>
            {t('coach_disclaimer')}
          </AppText>
        </View>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, marginBottom: Spacing.xl },
});
