/**
 * Onboarding shown after first sign-in (or replayed from Settings).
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
 *      9. DayStep           wake, bed and up to 3 work / study blocks
 *     10. StrengthsStep     skills to use or grow
 *     11. HabitsStep        habits that get in the way
 *     12. WhyStep           your reasons
 *     13. RemindersStep     morning / day / evening reminders (local notifications)
 *     14. ConsentStep       AI + privacy consent (required)
 *     15. CommitStep        three promises
 *     16. FeaturesStep      "Your first million starts here"
 *     17. PaywallStep       Plus plan with store prices, buy / restore (first run only)
 *   (YouStep, name + role, comes right after the language step)
 *   one fixed footer: the Continue button, 80% of the screen wide, at the same spot on every step
 *   (the paywall's price, terms and links sit in the page above it, so the button never moves)
 *
 * Goal answers are saved to Supabase at the end. Age range and income are saved to Supabase with the other profile answers; focus stays on the device (lib/profile).
 */
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, useWindowDimensions, View } from 'react-native';
import Animated, { FadeIn } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  AGES,
  blocksValid,
  ChoiceStep,
  CommitStep,
  ConsentStep,
  DayStep,
  DEFAULT_BED,
  DEFAULT_WAKE,
  FeaturesStep,
  finishFrom,
  FinishStep,
  FlowHeader,
  FOCUS,
  FOCUS_DETAILS,
  HabitsStep,
  INCOME_VALUE,
  INCOMES,
  InterstitialStep,
  LangStep,
  paywallCta,
  PaywallLinks,
  PaywallPrice,
  PaywallStep,
  PaywallTerms,
  PillButton,
  RemindersStep,
  SavingsStep,
  SHOW_PAYWALL,
  SKIPPABLE,
  STEPS,
  StrengthsStep,
  usePaywall,
  validateGoalDate,
  WhyStep,
  YouStep,
  type FinishMode,
  type Plan,
} from '@/components/onboarding';
import { AppText } from '@/components/ui';
import { ActionWidthRatio, MaxContentWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CONSENT_VERSION } from '@/lib/consent';
import { daysBetween, isValidDay, parseDay, toDay } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useI18n } from '@/lib/i18n';
import { loadProfile, saveProfile } from '@/lib/profile';
import { useFinishOnboarding, useMoney, useSettings, type Role, type Settings } from '@/lib/queries';
import { applyReminders, loadReminders, reminderText, SLOTS, type Reminders } from '@/lib/reminders';
import type { Habit, Skill } from '@shared/playbooks';
import type { Block } from '@shared/slots';

export default function OnboardingScreen() {
  const settings = useSettings();
  const money = useMoney();
  const c = useTheme();

  if (!settings.data || !money.data) {
    return (
      <View style={{ flex: 1, backgroundColor: c.background, alignItems: 'center', justifyContent: 'center' }}>
        <ActivityIndicator color={c.text} />
      </View>
    );
  }
  const f = computeFigures(money.data);
  return (
    <Flow settings={settings.data} latestSavings={f.netWorthIsDefault ? null : f.netWorth} />
  );
}

function Flow({ settings, latestSavings }: { settings: Settings; latestSavings: number | null }) {
  const c = useTheme();
  const { t, lang } = useI18n();
  const insets = useSafeAreaInsets();
  const { width: screenWidth } = useWindowDimensions();
  const actionWidth = Math.min(screenWidth * ActionWidthRatio, MaxContentWidth);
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
  const [age, setAge] = useState(settings.targetAge || 30);
  const [date, setDate] = useState(settings.deadline);
  const [savings, setSavings] = useState(latestSavings === null ? '' : String(latestSavings));
  const [name, setName] = useState(settings.displayName);
  const [role, setRole] = useState<Role | null>(settings.role);
  const [wake, setWake] = useState(settings.wake);
  const [bed, setBed] = useState(settings.bed);
  const [blocks, setBlocks] = useState<Block[]>(settings.workBlocks);
  const [skills, setSkills] = useState<Skill[]>(settings.skills);
  const [habits, setHabits] = useState<Habit[]>(settings.badHabits);
  const [consented, setConsented] = useState(false);
  const [reasons, setReasons] = useState<string[]>(settings.whyReasons);
  const [note, setNote] = useState(settings.whyNote);
  const [reminders, setReminders] = useState<Reminders>(loadReminders);
  const [reminderNotice, setReminderNotice] = useState<string | null>(null);
  const [savingReminders, setSavingReminders] = useState(false);
  const [plan, setPlan] = useState<Plan>('yearly');
  // last step: buying (or restoring) Plus finishes setup; so does the close button
  const pw = usePaywall(() => done());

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

  const goalOk = !!deadline && validateGoalDate(deadline, toDay());
  const canContinue =
    step === 'finish'
      ? goalOk && !finishError
      : step === 'savings'
        ? savingsValid
        : step === 'consent'
          ? consented
          : step === 'day'
            ? blocksValid(blocks)
            : true;

  function done() {
    if (finish.isPending) return; // a second tap (Continue, or closing the paywall) would save twice
    saveProfile({ focus, ageRange: ageRange[0] ?? null, income: income[0] ?? null });
    finish.mutate(
      {
        deadline: deadline ?? settings.deadline,
        birthday: mode === 'age' && isValidDay(birthday) ? birthday : null,
        targetAge: age,
        whyReasons: reasons,
        whyNote: note.trim(),
        savings: savings.trim() === '' || amount === latestSavings ? null : amount,
        lang,
        displayName: name.trim(),
        role,
        ageRange: ageRange[0] ?? null,
        wake,
        bed,
        workBlocks: blocks,
        skills,
        badHabits: habits,
        monthlyIncome: income[0] ? INCOME_VALUE[income[0] as keyof typeof INCOME_VALUE] ?? null : null,
        moneyGoal: settings.moneyGoal,
        goalDate: deadline,
        consentVersion: CONSENT_VERSION, // Next is disabled on the consent step until the box is ticked
      },
      {
        // setup is saved; build the plan next (a replay re-tunes, and a Free user's replay is skipped quietly there)
        onSuccess: () =>
          router.replace({
            pathname: '/plan-ready',
            params: replay ? { mode: 'retune', from: 'replay' } : { mode: 'first' },
          }),
      },
    );
  }

  const go = () => (last ? done() : setI(i + 1));

  async function saveReminders(r: Reminders) {
    setSavingReminders(true);
    const res = await applyReminders(r, reminderText(t)).catch(() => 'ok' as const);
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
    else if (step === 'paywall' && pw.offer) pw.buy(plan);
    else go();
  }

  function skip() {
    if (step === 'focus') setFocus([]);
    if (step === 'age') setAgeRange([]);
    if (step === 'income') setIncome([]);
    if (step === 'savings') setSavings('');
    if (step === 'day') {
      setWake(DEFAULT_WAKE);
      setBed(DEFAULT_BED);
      setBlocks([]);
    }
    if (step === 'strengths') setSkills([]);
    if (step === 'habits') setHabits([]);
    if (step === 'why') {
      setReasons([]);
      setNote('');
    }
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
        : step === 'paywall' && pw.offer
          ? paywallCta(t, pw.offer, plan)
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

          {step === 'you' ? <YouStep name={name} role={role} onName={setName} onRole={setRole} /> : null}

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

          {step === 'day' ? (
            <DayStep wake={wake} bed={bed} blocks={blocks} onWake={setWake} onBed={setBed} onBlocks={setBlocks} />
          ) : null}

          {step === 'strengths' ? <StrengthsStep value={skills} onChange={setSkills} /> : null}

          {step === 'habits' ? <HabitsStep value={habits} onChange={setHabits} /> : null}

          {step === 'why' ? <WhyStep reasons={reasons} note={note} onReasons={setReasons} onNote={setNote} /> : null}

          {step === 'reminders' ? (
            <RemindersStep
              value={reminders}
              onChange={setReminders}
              notice={Platform.OS === 'web' ? t('remind_web') : reminderNotice}
            />
          ) : null}

          {step === 'consent' ? <ConsentStep checked={consented} onChange={setConsented} /> : null}

          {step === 'commit' ? <CommitStep reasons={reasons} note={note} /> : null}

          {step === 'features' ? <FeaturesStep /> : null}

          {step === 'paywall' ? (
            <>
              <PaywallStep plan={plan} onPlan={setPlan} offer={pw.offer} />
              <View style={styles.paywallFoot}>
                {pw.offer ? <PaywallPrice plan={plan} offer={pw.offer} /> : null}
                {pw.offer ? <PaywallTerms plan={plan} offer={pw.offer} /> : null}
                <PaywallLinks onRestore={pw.restore} restoring={pw.restoring} />
              </View>
            </>
          ) : null}
        </Animated.View>
      </ScrollView>

      <View style={[styles.footer, { backgroundColor: c.background, paddingBottom: insets.bottom + Spacing.lg }]}>
        {/* fixed-height line so an error never pushes the button up */}
        <AppText variant="caption" color={c.danger} numberOfLines={2} style={[styles.center, styles.status, { width: actionWidth }]}>
          {finish.error && last ? finish.error.message : ''}
        </AppText>
        <View style={{ width: actionWidth }}>
          <PillButton
            label={label}
            onPress={next}
            disabled={!canContinue}
            loading={(last && finish.isPending) || savingReminders || (step === 'paywall' && (pw.buying || pw.loading))}
          />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  scroll: { flexGrow: 1, paddingHorizontal: Spacing.xl, paddingBottom: Spacing.xl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  footer: { alignItems: 'center', paddingTop: Spacing.xs, gap: Spacing.xs },
  status: { minHeight: 32, textAlignVertical: 'center' },
  paywallFoot: { marginTop: Spacing.xl },
  center: { textAlign: 'center' },
});
