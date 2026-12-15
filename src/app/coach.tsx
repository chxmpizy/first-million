/**
 * Coach screen (modal): the AI weekly review.
 *
 * Sections, top to bottom (components in src/components/coach/):
 *   1. Title + close button
 *   2. CoachIntroCard     before the first review only
 *   3. ReviewView         the latest review:
 *        ReviewSummaryCard → WinsCard → FocusCard → ChangesCard (old reviews: SuggestionCard × N)
 *   4. AskCoachButton     ask for a new review (Free: "N of 4 left this month"), or
 *      CoachLimitCard     out of reviews: reset date + "Get Plus" (Free) / back tomorrow (Plus fair use)
 *   5. Disclaimer
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AskCoachButton, CoachIntroCard, CoachLimitCard, ReviewView } from '@/components/coach';
import { AppText, IconButton, QueryState } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { notify } from '@/lib/notify';
import {
  CoachError,
  useCoachAllowance,
  useCoachReviews,
  useRequestCoachReview,
  type CoachLimitReason,
} from '@/lib/queries';

export default function CoachScreen() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const reviews = useCoachReviews();
  const request = useRequestCoachReview();
  const { allowance } = useCoachAllowance();
  // the server's 429 wins over our own count until the reset time passes
  const [serverLimit, setServerLimit] = useState<{ reason: CoachLimitReason; nextAt: string } | null>(null);

  const latest = reviews.data?.[0];
  const ready = !reviews.isLoading && !reviews.error && allowance !== null;
  const limit =
    allowance && !allowance.allowed
      ? { reason: allowance.reason, nextAt: allowance.nextAt }
      : serverLimit && Date.parse(serverLimit.nextAt) > Date.now()
        ? serverLimit
        : null;

  function ask() {
    request.mutate(lang, {
      onError: (e) => {
        const err = e instanceof CoachError ? e : new CoachError('network', e.message);
        if (err.code === 'limit_reached' && err.reason && err.nextAt) {
          setServerLimit({ reason: err.reason, nextAt: err.nextAt });
          return;
        }
        const msg =
          err.code === 'limit_reached'
            ? t('coach_err_limit')
            : err.code === 'profile_incomplete'
              ? t('coach_err_profile')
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

          {ready && limit ? <CoachLimitCard reason={limit.reason} nextAt={limit.nextAt} /> : null}
          {ready && !limit && allowance?.allowed ? (
            <AskCoachButton hasReview={!!latest} pending={request.isPending} left={allowance.left} onPress={ask} />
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
