/**
 * Settings tab.
 *
 * Sections, top to bottom (components in src/components/settings/):
 *   1. Profile        signed-in email, Edit profile (→ /profile: name, role, wake/bed, blocks,
 *                     skills, habits), GoalDateSetting
 *   2. Plan           Re-tune my plan (Plus → /plan-ready retune; Free → /paywall),
 *                     ReviewDaySetting, ReplayOnboardingCard
 *   3. App            LanguageSetting, RemindersSetting
 *   4. Subscription   Plus status, Manage subscription (the store's subscription page)
 *   5. Legal          Privacy, Terms (hidden until consent.ts has the URLs)
 *   6. Sign out, DeleteAccountCard (two-step confirm)
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { Linking, Platform, View } from 'react-native';

import {
  DeleteAccountCard,
  GoalDateSetting,
  LanguageSetting,
  RemindersSetting,
  ReplayOnboardingCard,
  ReviewDaySetting,
  SettingsRow,
} from '@/components/settings';
import { QueryState, Screen, SectionTitle } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { signOut, subscriptionUrl } from '@/lib/account';
import { useAuth } from '@/lib/auth';
import { PRIVACY_URL, TERMS_URL } from '@/lib/consent';
import { useI18n } from '@/lib/i18n';
import { ask, notify } from '@/lib/notify';
import { usePlus } from '@/lib/purchases';
import { useSettings } from '@/lib/queries';

export default function SettingsScreen() {
  const { t } = useI18n();
  const { session } = useAuth();
  const settings = useSettings();
  const { plus, loading: plusLoading } = usePlus();
  const [signingOut, setSigningOut] = useState(false);
  const manageUrl = subscriptionUrl(Platform.OS);

  async function retune() {
    if (!plus) {
      router.push('/paywall');
      return;
    }
    const yes = await ask(t('st_retune_q'), t('st_retune_body'), { ok: t('st_retune'), cancel: t('cancel') });
    if (yes) router.push({ pathname: '/plan-ready', params: { mode: 'retune' } });
  }

  async function onSignOut() {
    const yes = await ask(t('sign_out_q'), undefined, { ok: t('sign_out'), cancel: t('cancel') }, true);
    if (!yes) return;
    setSigningOut(true);
    try {
      await signOut();
    } catch (e) {
      setSigningOut(false);
      notify(t('sign_out'), (e as Error).message);
    }
  }

  const open = (url: string) => Linking.openURL(url).catch(() => {});

  return (
    <Screen title={t('settings')}>
      <QueryState loading={settings.isLoading} error={settings.error} />

      <SectionTitle title={t('st_profile')} />
      <SettingsRow
        icon="person"
        label={t('st_edit_profile')}
        detail={session?.user.email ?? undefined}
        onPress={() => router.push('/profile')}
        disabled={!settings.data}
      />
      <GoalDateSetting
        key={settings.data?.goalDate ?? settings.data?.deadline ?? ''}
        settings={settings.data}
      />

      <SectionTitle title={t('tab_plan')} />
      <SettingsRow
        icon="refresh"
        label={t('st_retune')}
        detail={plus ? t('st_retune_detail') : t('st_plus_only')}
        onPress={retune}
        loading={plusLoading}
      />
      <ReviewDaySetting settings={settings.data} />
      <ReplayOnboardingCard settings={settings.data} />

      <SectionTitle title={t('st_app')} />
      <LanguageSetting />
      <RemindersSetting />

      <SectionTitle title={t('st_subscription')} />
      <SettingsRow
        icon="sparkles"
        label={plus ? t('st_plus_active') : t('st_free')}
        detail={plus ? undefined : t('st_get_plus')}
        onPress={() => router.push('/paywall')}
        loading={plusLoading}
      />
      {manageUrl ? <SettingsRow icon="card" label={t('st_manage_sub')} onPress={() => open(manageUrl)} /> : null}

      {PRIVACY_URL || TERMS_URL ? <SectionTitle title={t('st_legal')} /> : null}
      {PRIVACY_URL ? <SettingsRow icon="shield" label={t('consent_privacy')} onPress={() => open(PRIVACY_URL)} /> : null}
      {TERMS_URL ? <SettingsRow icon="doc" label={t('consent_terms')} onPress={() => open(TERMS_URL)} /> : null}

      <View style={{ marginTop: Spacing.lg }}>
        <SettingsRow icon="logout" label={t('sign_out')} onPress={onSignOut} loading={signingOut} />
        <DeleteAccountCard />
      </View>
    </Screen>
  );
}
