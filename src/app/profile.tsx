/**
 * Edit profile (modal, opened from Settings). The same pickers as setup, on one page:
 *   YouStep        name (never sent to the AI) + role
 *   DayStep        wake, bed, up to 3 work / study blocks
 *   StrengthsStep  skills
 *   HabitsStep     habits that get in the way
 * Save writes the settings row. The current plan is not changed; a Plus user can re-tune it from Settings.
 */
import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { blocksValid, DayStep, FlowHeader, HabitsStep, PillButton, StrengthsStep, YouStep } from '@/components/onboarding';
import { AppText } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { useI18n } from '@/lib/i18n';
import { useSettings, useUpdateSettings, type Role, type Settings } from '@/lib/queries';
import type { Habit, Skill } from '@shared/playbooks';
import type { Block } from '@shared/slots';

export default function ProfileScreen() {
  const settings = useSettings();
  const c = useTheme();
  if (!settings.data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.text} />
      </View>
    );
  }
  return <ProfileForm settings={settings.data} />;
}

function ProfileForm({ settings }: { settings: Settings }) {
  const c = useTheme();
  const { t } = useI18n();
  const insets = useSafeAreaInsets();
  const save = useUpdateSettings();

  const [name, setName] = useState(settings.displayName);
  const [role, setRole] = useState<Role | null>(settings.role);
  const [wake, setWake] = useState(settings.wake);
  const [bed, setBed] = useState(settings.bed);
  const [blocks, setBlocks] = useState<Block[]>(settings.workBlocks);
  const [skills, setSkills] = useState<Skill[]>(settings.skills);
  const [habits, setHabits] = useState<Habit[]>(settings.badHabits);

  const close = () => (router.canGoBack() ? router.back() : router.replace('/settings'));

  function onSave() {
    save.mutate(
      { displayName: name, role, wake, bed, workBlocks: blocks, skills, badHabits: habits },
      { onSuccess: close },
    );
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <FlowHeader onClose={close} />
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <View style={styles.inner}>
          <YouStep name={name} role={role} onName={setName} onRole={setRole} />
          <View style={styles.gap} />
          <DayStep wake={wake} bed={bed} blocks={blocks} onWake={setWake} onBed={setBed} onBlocks={setBlocks} />
          <View style={styles.gap} />
          <StrengthsStep value={skills} onChange={setSkills} />
          <View style={styles.gap} />
          <HabitsStep value={habits} onChange={setHabits} />
        </View>
      </ScrollView>
      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <View style={styles.inner}>
          {save.error ? (
            <AppText color={c.danger} style={{ textAlign: 'center', marginBottom: Spacing.sm }}>
              {save.error.message}
            </AppText>
          ) : null}
          <AppText variant="caption" style={{ textAlign: 'center', marginBottom: Spacing.sm }}>
            {t('st_profile_note')}
          </AppText>
          <PillButton label={t('save')} onPress={onSave} loading={save.isPending} disabled={!blocksValid(blocks)} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  gap: { height: Spacing.xxl },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm },
});
