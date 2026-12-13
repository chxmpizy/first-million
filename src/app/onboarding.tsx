/**
 * Onboarding: 6-step setup shown after first sign-in (or replayed from Plan → Settings).
 *
 * Layout (components in src/components/onboarding/):
 *   OnboardingTopBar   back, progress segments, close (replay only)
 *   one step at a time:
 *     1. LangStep      English / ไทย
 *     2. FinishStep    deadline from birthday + age, or a date
 *     3. SavingsStep   savings right now
 *     4. PacksStep     starter task packs
 *     5. WhyStep       your reasons
 *     6. CommitStep    three promises
 *   Continue / Commit button at the bottom
 *
 * Flow below keeps every answer and saves them all at the end.
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  CommitStep,
  finishFrom,
  FinishStep,
  LangStep,
  OnboardingTopBar,
  PacksStep,
  SavingsStep,
  STEPS,
  WhyStep,
  type FinishMode,
} from '@/components/onboarding';
import { AppText, Button } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { PACKS, type Pack } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, isValidDay, parseDay } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';
import { useFinishOnboarding, useMoney, useSettings, useTasks, type Settings } from '@/lib/queries';

export default function OnboardingScreen() {
  const settings = useSettings();
  const money = useMoney();
  const tasks = useTasks();
  const c = useTheme();

  if (!settings.data || !money.data || !tasks.data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.text} />
      </View>
    );
  }
  const f = computeFigures(money.data);
  return (
    <Flow
      settings={settings.data}
      latestSavings={f.netWorthIsDefault ? null : f.netWorth}
      taskCount={tasks.data.length}
    />
  );
}

function Flow({ settings, latestSavings, taskCount }: { settings: Settings; latestSavings: number | null; taskCount: number }) {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const finish = useFinishOnboarding();

  const [i, setI] = useState(0);
  const step = STEPS[i];

  // answers, pre-filled from what is already saved
  const [mode, setMode] = useState<FinishMode>(settings.birthday || !settings.onboarded ? 'age' : 'date');
  const [birthday, setBirthday] = useState(settings.birthday ?? '');
  const [age, setAge] = useState(settings.targetAge || 24);
  const [date, setDate] = useState(settings.deadline);
  const [savings, setSavings] = useState(latestSavings === null ? '' : String(latestSavings));
  const [packs, setPacks] = useState<Pack[]>(taskCount === 0 ? [...PACKS] : []);
  const [reasons, setReasons] = useState<string[]>(settings.whyReasons);
  const [note, setNote] = useState(settings.whyNote);

  const deadline = mode === 'age' ? finishFrom(birthday, age) : isValidDay(date) ? date : null;
  const daysLeft = deadline ? daysBetween(new Date(), parseDay(deadline)) : null;
  const finishError =
    mode === 'age' && birthday && !isValidDay(birthday)
      ? t('err_birthday')
      : mode === 'date' && date && !isValidDay(date)
        ? t('err_birthday')
        : daysLeft !== null && daysLeft <= 0
          ? t('err_future')
          : null;

  const amount = Number(savings.replace(/[,\s฿]/g, ''));
  const savingsValid = savings.trim() === '' || (Number.isFinite(amount) && amount >= 0);

  const canContinue =
    step === 'finish' ? !!deadline && !finishError : step === 'savings' ? savingsValid : true;

  function done() {
    finish.mutate(
      {
        deadline: deadline ?? settings.deadline,
        birthday: mode === 'age' && isValidDay(birthday) ? birthday : null,
        targetAge: age,
        whyReasons: reasons,
        whyNote: note.trim(),
        savings: savings.trim() === '' || amount === latestSavings ? null : amount,
        packs,
        lang,
      },
      { onSuccess: () => router.replace('/') },
    );
  }

  const next = () => (i < STEPS.length - 1 ? setI(i + 1) : done());

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <OnboardingTopBar
        step={i}
        count={STEPS.length}
        onBack={() => setI(i - 1)}
        onClose={replay ? () => router.back() : undefined}
      />

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <Animated.View key={step} entering={FadeInRight.duration(320)} style={styles.inner}>
          <AppText variant="caption">{t('step_of', { n: i + 1, t: STEPS.length })}</AppText>

          {step === 'lang' ? <LangStep /> : null}

          {step === 'finish' ? (
            <FinishStep
              mode={mode}
              birthday={birthday}
              age={age}
              date={date}
              deadline={deadline}
              daysLeft={daysLeft}
              error={finishError}
              onMode={setMode}
              onBirthday={setBirthday}
              onAge={setAge}
              onDate={setDate}
            />
          ) : null}

          {step === 'savings' ? (
            <SavingsStep
              value={savings}
              valid={savingsValid}
              same={savings.trim() !== '' && amount === latestSavings}
              onChange={setSavings}
            />
          ) : null}

          {step === 'packs' ? <PacksStep packs={packs} taskCount={taskCount} onChange={setPacks} /> : null}

          {step === 'why' ? <WhyStep reasons={reasons} note={note} onReasons={setReasons} onNote={setNote} /> : null}

          {step === 'commit' ? <CommitStep reasons={reasons} note={note} error={finish.error?.message} /> : null}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <View style={styles.inner}>
          <Button
            label={step === 'commit' ? t('commit_btn') : t('continue')}
            icon={step === 'commit' ? 'check' : 'arrowRight'}
            onPress={next}
            disabled={!canContinue}
            loading={finish.isPending}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl, paddingBottom: Spacing.xxl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
});
