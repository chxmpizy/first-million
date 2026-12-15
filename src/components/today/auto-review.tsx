import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, Icon, PressableScale } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { shouldAutoReview } from '@/lib/auto-review';
import { useI18n } from '@/lib/i18n';
import { useCoachAllowance, useCoachReviews, useRequestCoachReview, useSettings } from '@/lib/queries';

// one automatic request per app session, so focusing Today again never fires a second review
let attempted = false;
let readyBanner = false;

/**
 * Asks the coach for the weekly review in the background when it is due (see shouldAutoReview), then
 * shows a "ready" banner linking to /coach. Failures are silent; the server stays the authority on limits.
 */
export function AutoReview() {
  const c = useTheme();
  const { t, lang } = useI18n();
  const settings = useSettings();
  const reviews = useCoachReviews();
  const { allowance } = useCoachAllowance();
  const request = useRequestCoachReview();
  const [ready, setReady] = useState(readyBanner);

  const reviewDay = settings.data?.reviewDay;
  const loaded = reviewDay !== undefined && !!reviews.data && !!allowance;
  const lastReviewAt = reviews.data?.[0]?.created_at ?? null;
  const allowed = !!allowance?.allowed;

  useFocusEffect(
    useCallback(() => {
      if (attempted || !loaded || reviewDay === undefined) return;
      if (!shouldAutoReview({ now: new Date(), reviewDay, lastReviewAt, allowed })) return;
      attempted = true;
      request.mutate(lang, {
        onSuccess: () => {
          readyBanner = true;
          setReady(true);
        },
        onError: () => {}, // silent
      });
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [loaded, reviewDay, lastReviewAt, allowed, lang]),
  );

  if (!ready) return null;
  return (
    <PressableScale
      accessibilityRole="button"
      haptic
      onPress={() => {
        readyBanner = false;
        setReady(false);
        router.push('/coach');
      }}>
      <Card tone="accent" index={3}>
        <View style={styles.row}>
          <View style={[styles.icon, { backgroundColor: c.accent }]}>
            <Icon name="sparkles" size={18} color={c.onAccent} />
          </View>
          <AppText variant="heading" style={{ flex: 1 }}>
            {t('review_ready_banner')}
          </AppText>
        </View>
      </Card>
    </PressableScale>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md },
  icon: { width: 38, height: 38, borderRadius: 19, alignItems: 'center', justifyContent: 'center' },
});
