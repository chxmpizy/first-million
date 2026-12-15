/**
 * Per-user data kept on this phone, cleared whenever a session ends (sign-out, account deletion,
 * or a session that expires on its own) so the next account never sees or gets the previous one's:
 *   - scheduled notifications (task reminders show task titles; daily reminders)
 *   - daily reminder times (fm.reminders)
 *   - setup prefill: focus, age range, income (fm.profile)
 *   - the automatic weekly review's per-session state (attempted, ready banner)
 * Kept: language (fm.lang) and "intro seen" (fm.introSeen), which belong to the phone.
 * RevenueCat is logged out separately (logOutPurchases).
 */
import { resetAutoReviewSession } from '@/lib/auto-review';
import { clearProfile } from '@/lib/profile';
import { clearAllReminders } from '@/lib/reminders';

export async function clearLocalUserData(): Promise<void> {
  resetAutoReviewSession();
  clearProfile();
  await clearAllReminders();
}
