/**
 * Onboarding shown after first sign-in (or replayed from Plan → Settings).
 * One question per screen on a light grey page, pill answers, big black Continue at the bottom.
 *
 * Layout (components in src/components/onboarding/):
 *   FlowHeader          back chevron, Skip (or close when replaying)
 *   one step at a time:
 *      1. LangStep          English / ไทย
 *      2. ChoiceStep        what matters most (multi-select, detail line on picked answers)
 *      3. InterstitialStep  "That was the first step…"
 *      4. ChoiceStep        age range
 *      5. ChoiceStep        monthly income range
 *      6. InterstitialStep  "You're building a plan that grows with you"
 *      7. FinishStep        deadline from birthday + age, or a date
 *      8. SavingsStep       savings right now
 *      9. PacksStep         starter task packs
 *     10. WhyStep           your reasons
 *     11. RemindersStep     morning / day / evening reminders (local notifications)
 *     12. CommitStep        three promises
 *     13. FeaturesStep      "Your first million starts here"
 *     14. PaywallStep       Pro plan (UI only, first run only)
 *   footnote + PillButton at the bottom
 *
 * Goal answers are saved to Supabase at the end. Focus / age / income stay on the device (lib/profile).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AGES,
  ChoiceStep,
  CommitStep,
  FeaturesStep,
  finishFrom,
  FinishStep,
  FlowHeader,
  FOCUS,
  FOCUS_DETAILS,
  INCOMES,
  InterstitialStep,
  LangStep,
  PacksStep,
  PaywallPrice,
  PaywallStep,
  PillButton,
  RemindersStep,
  SavingsStep,
  SHOW_PAYWALL,
  SKIPPABLE,
  STEPS,
  WhyStep,
  type FinishMode,
  type Plan,
} from '@/components/onboarding';
import { AppText } from '@/components/ui';
import { MaxContentWidth, Spacing } from '@/constants/theme';
import { PACKS, type Pack } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, isValidDay, parseDay } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';
import { loadProfile, saveProfile } from '@/lib/profile';
import { useFinishOnboarding, useMoney, useSettings, useTasks, type Settings } from '@/lib/queries';
import { applyReminders, loadReminders, SLOTS, type ReminderSlot, type Reminders } from '@/lib/reminders';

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

  // the Pro screen only shows on the first run
  const [steps] = useState(() => STEPS.filter((s) => s !== 'paywall' || (SHOW_PAYWALL && !replay)));
  const [i, setI] = useState(0);
  const step = steps[i];
  const last = i === steps.length - 1;

  // answers, pre-filled from what is already saved
  const [profile] = useState(loadProfile);
  const [focus, setFocus] = useState<string[]>(profile.focus);
  const [ageRange, setAgeRange] = useState<string[]>(profile.ageRange ? [profile.ageRange] : []);
  const [income, setIncome] = useState<string[]>(profile.income ? [profile.income] : []);
  const [mode, setMode] = useState<FinishMode>(settings.birthday || !settings.onboarded ? 'age' : 'date');
  const [birthday, setBirthday] = useState(settings.birthday ?? '');
  const [age, setAge] = useState(settings.targetAge || 24);
  const [date, setDate] = useState(settings.deadline);
  const [savings, setSavings] = useState(latestSavings === null ? '' : String(latestSavings));
  const [packs, setPacks] = useState<Pack[]>(taskCount === 0 ? [...PACKS] : []);
  const [reasons, setReasons] = useState<string[]>(settings.whyReasons);
  const [note, setNote] = useState(settings.whyNote);
  const [reminders, setReminders] = useState<Reminders>(loadReminders);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [savingReminders, setSavingReminders] = useState(false);
  const [plan, setPlan] = useState<Plan>('yearly');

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

  const canContinue = step === 'finish' ? !!deadline && !finishError : step === 'savings' ? savingsValid : true;

  function done() {
    saveProfile({ focus, ageRange: ageRange[0] ?? null, income: income[0] ?? null });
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

  const go = () => (last ? done() : setI(i + 1));

  async function saveReminders(r: Reminders) {
    setSavingReminders(true);
    const text = Object.fromEntries(
      SLOTS.map((s) => [s, { title: t(`notif_${s}_t`), body: t(`notif_${s}_b`) }]),
    ) as Record<ReminderSlot, { title: string; body: string }>;
    const res = await applyReminders(r, text).catch(() => 'ok' as const);
    setSavingReminders(false);
    if (res === 'denied' && !reminderNotice) {
      // explain once, the next tap moves on
      setReminderNotice(t('remind_denied'));
      return;
    }
    go();
  }

  function next() {
    if (step === 'reminders') saveReminders(reminders);
    else go();
  }

  function skip() {
    if (step === 'focus') setFocus([]);
    if (step === 'age') setAgeRange([]);
    if (step === 'income') setIncome([]);
    if (step === 'savings') setSavings('');
    if (step === 'packs') setPacks([]);
    if (step === 'why') (setReasons([]), setNote(''));
    if (step === 'reminders') {
      const off = Object.fromEntries(SLOTS.map((s) => [s, { ...reminders[s], on: false }])) as Reminders;
      setReminders(off);
      saveReminders(off);
      return;
    }
    go();
  }

  const label =
    step === 'commit'
      ? t('commit_btn')
      : step === 'features'
        ? last
          ? t('lets_go')
          : t('continue')
        : step === 'paywall'
          ? t('pw_cta')
          : t('continue');

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} style={{ flex: 1, backgroundColor: c.background }}>
      <FlowHeader
        onBack={i > 0 && step !== 'paywall' ? () => setI(i - 1) : undefined}
        onSkip={SKIPPABLE.includes(step) ? skip : undefined}
        onClose={step === 'paywall' ? done : replay && i === 0 ? () => router.back() : undefined}
      />

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <Animated.View key={step} entering={FadeIn.duration(320)} style={[styles.inner, { flexGrow: 1 }]}>
          {step === 'lang' ? <LangStep /> : null}

          {step === 'focus' ? (
            <ChoiceStep
              title="q_focus"
              body="pace_sub"
              prefix="focus_"
              options={FOCUS}
              withDetails={FOCUS_DETAILS}
              value={focus}
              onChange={setFocus}
              multi
            />
          ) : null}

          {step === 'first' ? <InterstitialStep kind="first" /> : null}

          {step === 'age' ? (
            <ChoiceStep title="q_age" body="pace_sub" prefix="age_" options={AGES} value={ageRange} onChange={setAgeRange} />
          ) : null}

          {step === 'income' ? (
            <ChoiceStep title="q_income" body="income_sub" prefix="inc_" options={INCOMES} value={income} onChange={setIncome} />
          ) : null}

          {step === 'grow' ? <InterstitialStep kind="grow" /> : null}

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

          {step === 'reminders' ? (
            <RemindersStep
              value={reminders}
              onChange={setReminders}
              notice={Platform.OS === 'web' ? t('remind_web') : reminderNotice}
            />
          ) : null}

          {step === 'commit' ? <CommitStep reasons={reasons} note={note} /> : null}

          {step === 'features' ? <FeaturesStep /> : null}

          {step === 'paywall' ? <PaywallStep plan={plan} onPlan={setPlan} /> : null}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { paddingBottom: insets.bottom + Spacing.lg }]}>
        <View style={styles.inner}>
          {finish.error && last ? (
            <AppText color={c.danger} style={styles.center}>
              {finish.error.message}
            </AppText>
          ) : null}
          {step === 'paywall' ? <PaywallPrice plan={plan} /> : null}
          <PillButton
            label={label}
            onPress={next}
            disabled={!canContinue}
            loading={(last && finish.isPending) || savingReminders}
          />
          {step === 'paywall' ? (
            <AppText variant="caption" style={[styles.center, { marginTop: Spacing.md }]}>
              {t('pw_note')}
            </AppText>
          ) : null}
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.sm, gap: Spacing.sm },
  center: { textAlign: 'center' },
});
