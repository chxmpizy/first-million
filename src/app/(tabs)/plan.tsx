/**
 * Plan tab: the long-term plan, house rules and settings.
 *
 * Sections, top to bottom (components in src/components/plan/):
 *   1. PhaseCard × N         the phases of the 2-year plan
 *   2. RuleRow × N           "Our rules"
 *   3. Settings:
 *      - LanguageSetting       English / ไทย
 *      - ReplayOnboardingCard  run onboarding again
 *      - DeadlineSetting       goal deadline date
 *   4. Sign out button (also in the header)
 */
import { Alert, Platform } from 'react-native';

import { DeadlineSetting, LanguageSetting, PhaseCard, ReplayOnboardingCard, RuleRow } from '@/components/plan';
import { Button, IconButton, Screen, SectionTitle } from '@/components/ui';
import { useContent } from '@/data/content';
import { useI18n } from '@/lib/i18n';
import { useSettings } from '@/lib/queries';
import { supabase } from '@/lib/supabase';

export default function PlanScreen() {
  const { t } = useI18n();
  const { phases: PHASES, rules: RULES } = useContent();
  const settings = useSettings();

  function signOut() {
    const go = () => supabase.auth.signOut();
    if (Platform.OS === 'web') {
      if (window.confirm(t('sign_out_q'))) go();
      return;
    }
    Alert.alert(t('sign_out_q'), undefined, [
      { text: t('cancel'), style: 'cancel' },
      { text: t('sign_out'), style: 'destructive', onPress: go },
    ]);
  }

  return (
    <Screen
      title={t('plan_title')}
      subtitle={t('plan_sub')}
      right={<IconButton icon="logout" label={t('sign_out')} onPress={signOut} />}>
      {PHASES.map((p, i) => (
        <PhaseCard key={p.title} phase={p} index={i} />
      ))}

      <SectionTitle title={t('our_rules')} />
      {RULES.map((r, i) => (
        <RuleRow key={r.title} rule={r} index={i} />
      ))}

      <SectionTitle title={t('settings')} />
      <LanguageSetting />
      <ReplayOnboardingCard settings={settings.data} />
      <DeadlineSetting settings={settings.data} />
      <Button label={t('sign_out')} kind="danger" icon="logout" onPress={signOut} />
    </Screen>
  );
}
