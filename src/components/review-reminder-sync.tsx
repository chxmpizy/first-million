import { router } from 'expo-router';
import * as Notifications from 'expo-notifications';
import { useEffect } from 'react';
import { Platform } from 'react-native';

import { useI18n } from '@/lib/i18n';
import { useSettings } from '@/lib/queries';
import { scheduleReviewNotification } from '@/lib/reminders';

/** Schedules the weekly review notification from the review day, and opens /coach when it is tapped. */
export function ReviewReminderSync() {
  const { t, lang } = useI18n();
  const reviewDay = useSettings().data?.reviewDay;
  useEffect(() => {
    if (reviewDay === undefined) return;
    scheduleReviewNotification(reviewDay, { title: t('notif_review_t'), body: t('notif_review_b') });
    // re-run when the review day or the language changes
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reviewDay, lang]);
  return Platform.OS === 'web' ? null : <ReviewTapRouter />;
}

/** Cold start and background taps both arrive through the last notification response */
function ReviewTapRouter() {
  const response = Notifications.useLastNotificationResponse();
  const id = response?.notification.request.identifier;
  const kind = response?.notification.request.content.data?.kind;
  useEffect(() => {
    if (!id || kind !== 'review') return;
    router.push('/coach');
    // handled: forget it, so a remount of this component doesn't open /coach again
    try {
      Notifications.clearLastNotificationResponse();
    } catch {
      // not available on this platform: nothing to clear
    }
  }, [id, kind]);
  return null;
}
