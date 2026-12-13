import { router, useLocalSearchParams } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, View } from 'react-native';
import Animated, { FadeIn, FadeInDown, FadeInRight } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { AppText, Button, Card, Field, Icon, IconButton, PressableScale, Segmented, type IconName } from '@/components/ui';
import { CategoryColors, MaxContentWidth, Radius, Spacing } from '@/constants/theme';
import { DEFAULT_TASKS, PACKS, type Pack } from '@/data/default-tasks';
import { useTheme } from '@/hooks/use-theme';
import { daysBetween, isValidDay, parseDay, toDay } from '@/lib/date';
import { computeFigures } from '@/lib/figures';
import { useI18n, type Lang, type TKey } from '@/lib/i18n';
import { useFinishOnboarding, useMoney, useSettings, useTasks, type Settings } from '@/lib/queries';

type Step = 'lang' | 'finish' | 'savings' | 'packs' | 'why' | 'commit';
const STEPS: Step[] = ['lang', 'finish', 'savings', 'packs', 'why', 'commit'];

const PACK_STYLE: Record<Pack, { icon: IconName; color: string }> = {
  morning: { icon: 'sun', color: '#F4E2A6' },
  deep: { icon: 'sparkles', color: CategoryColors.deep },
  client: { icon: 'chat', color: CategoryColors.client },
  classes: { icon: 'book', color: CategoryColors.study },
  health: { icon: 'walk', color: CategoryColors.health },
  evening: { icon: 'moon', color: CategoryColors.life },
  weekend: { icon: 'calendarWeek', color: CategoryColors.work },
};
const REASONS = ['family', 'independence', 'freedom', 'security'] as const;

/** birthday + age, keeping month and day (29 Feb falls back to 28 Feb) */
function finishFrom(birthday: string, age: number): string | null {
  if (!isValidDay(birthday)) return null;
  const b = parseDay(birthday);
  const d = new Date(b.getFullYear() + age, b.getMonth(), b.getDate());
  if (d.getMonth() !== b.getMonth()) d.setDate(0);
  return toDay(d);
}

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
  const { t, lang, setLang, long } = useI18n();
  const insets = useSafeAreaInsets();
  const { replay } = useLocalSearchParams<{ replay?: string }>();
  const finish = useFinishOnboarding();

  const [i, setI] = useState(0);
  const step = STEPS[i];

  // answers, pre-filled from what is already saved
  const [mode, setMode] = useState<'age' | 'date'>(settings.birthday || !settings.onboarded ? 'age' : 'date');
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
  const packCount = DEFAULT_TASKS.filter((d) => packs.includes(d.pack)).length;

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
      <View style={[styles.top, { paddingTop: insets.top + Spacing.md }]}>
        <View style={styles.topInner}>
          {i > 0 ? (
            <IconButton icon="arrowLeft" label={t('back')} size={44} onPress={() => setI(i - 1)} />
          ) : (
            <View style={{ width: 44 }} />
          )}
          <View style={styles.progress}>
            {STEPS.map((s, k) => (
              <View key={s} style={[styles.seg, { backgroundColor: k <= i ? c.primary : c.surfaceMuted }]} />
            ))}
          </View>
          {replay ? (
            <IconButton icon="close" label={t('close')} size={44} onPress={() => router.back()} />
          ) : (
            <View style={{ width: 44 }} />
          )}
        </View>
      </View>

      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={styles.scroll}>
        <Animated.View key={step} entering={FadeInRight.duration(320)} style={styles.inner}>
          <AppText variant="caption">{t('step_of', { n: i + 1, t: STEPS.length })}</AppText>

          {step === 'lang' ? (
            <StepBody title={t('ob_lang_title')} body={t('ob_lang_body')}>
              {(['en', 'th'] as Lang[]).map((l) => (
                <Option
                  key={l}
                  selected={lang === l}
                  onPress={() => setLang(l)}
                  title={l === 'en' ? 'English' : 'ไทย'}
                  sub={l === 'en' ? 'Win today, one task at a time.' : 'ทำวันนี้ให้ดี ทีละอย่าง'}
                  badge={<Badge text={l === 'en' ? 'EN' : 'TH'} />}
                />
              ))}
            </StepBody>
          ) : null}

          {step === 'finish' ? (
            <StepBody title={t('ob_finish_title')} body={t('ob_finish_body')}>
              <Segmented
                options={[
                  { value: 'age', label: t('finish_age') },
                  { value: 'date', label: t('finish_date') },
                ]}
                value={mode}
                onChange={setMode}
              />
              <Card style={{ marginTop: Spacing.md }}>
                {mode === 'age' ? (
                  <>
                    <AppText variant="label" muted style={styles.label}>
                      {t('birthday')}
                    </AppText>
                    <Field value={birthday} onChangeText={setBirthday} placeholder="YYYY-MM-DD" maxLength={10} autoCorrect={false} />
                    <AppText variant="label" muted style={[styles.label, { marginTop: Spacing.lg }]}>
                      {t('target_age')}
                    </AppText>
                    <View style={styles.stepper}>
                      <IconButton icon="minus" label="-1" onPress={() => setAge(Math.max(16, age - 1))} />
                      <AppText variant="number" style={{ minWidth: 70, textAlign: 'center' }}>
                        {age}
                      </AppText>
                      <IconButton icon="plus" label="+1" onPress={() => setAge(Math.min(80, age + 1))} />
                    </View>
                  </>
                ) : (
                  <>
                    <AppText variant="label" muted style={styles.label}>
                      {t('finish_date_label')}
                    </AppText>
                    <Field value={date} onChangeText={setDate} placeholder="YYYY-MM-DD" maxLength={10} autoCorrect={false} />
                  </>
                )}
              </Card>
              {finishError ? (
                <AppText color={c.danger}>{finishError}</AppText>
              ) : deadline && daysLeft !== null ? (
                <Animated.View entering={FadeIn} style={[styles.result, { backgroundColor: c.inverse }]}>
                  <Icon name="goals" size={18} color={c.accent} />
                  <AppText color={c.onInverse} style={{ flex: 1 }}>
                    {t('finish_result', { date: long(parseDay(deadline)), n: daysLeft.toLocaleString('en-US') })}
                  </AppText>
                </Animated.View>
              ) : null}
            </StepBody>
          ) : null}

          {step === 'savings' ? (
            <StepBody title={t('ob_savings_title')} body={t('ob_savings_body')}>
              <Card>
                <Field
                  value={savings}
                  onChangeText={setSavings}
                  placeholder="฿ 8,000"
                  keyboardType="decimal-pad"
                  style={{ fontSize: 28, minHeight: 70 }}
                />
                {!savingsValid ? (
                  <AppText variant="caption" color={c.danger} style={{ marginTop: 6 }}>
                    {t('err_amount')}
                  </AppText>
                ) : savings.trim() !== '' && amount === latestSavings ? (
                  <AppText variant="caption" style={{ marginTop: 6 }}>
                    {t('ob_savings_same')}
                  </AppText>
                ) : null}
              </Card>
            </StepBody>
          ) : null}

          {step === 'packs' ? (
            <StepBody title={t('ob_packs_title')} body={taskCount ? t('ob_packs_existing', { n: taskCount }) : t('ob_packs_body')}>
              {PACKS.map((p) => {
                const on = packs.includes(p);
                const n = DEFAULT_TASKS.filter((d) => d.pack === p).length;
                return (
                  <Option
                    key={p}
                    selected={on}
                    multi
                    onPress={() => setPacks(on ? packs.filter((x) => x !== p) : [...packs, p])}
                    title={t(`pack_${p}` as TKey)}
                    sub={t(`pack_${p}_d` as TKey)}
                    meta={t('pack_tasks', { n })}
                    badge={
                      <View style={[styles.packIcon, { backgroundColor: PACK_STYLE[p].color }]}>
                        <Icon name={PACK_STYLE[p].icon} size={18} color={c.onAccent} />
                      </View>
                    }
                  />
                );
              })}
              <AppText muted style={{ textAlign: 'center' }}>
                {t('packs_total', { n: packCount })}
              </AppText>
            </StepBody>
          ) : null}

          {step === 'why' ? (
            <StepBody title={t('ob_why_title')} body={t('ob_why_body')}>
              {REASONS.map((r) => {
                const on = reasons.includes(r);
                return (
                  <Option
                    key={r}
                    selected={on}
                    multi
                    onPress={() => setReasons(on ? reasons.filter((x) => x !== r) : [...reasons, r])}
                    title={t(`why_${r}` as TKey)}
                    badge={
                      <View style={[styles.packIcon, { backgroundColor: on ? c.accent : c.background }]}>
                        <Icon name="heart" size={16} color={on ? c.onAccent : c.textSecondary} />
                      </View>
                    }
                  />
                );
              })}
              <Field
                value={note}
                onChangeText={setNote}
                placeholder={t('why_note_ph')}
                multiline
                maxLength={300}
                style={{ minHeight: 90, paddingTop: 14, textAlignVertical: 'top', backgroundColor: c.surface }}
              />
            </StepBody>
          ) : null}

          {step === 'commit' ? (
            <StepBody title={t('ob_commit_title')} body={t('ob_commit_body')}>
              <Card tone="inverse">
                {(['commit_1', 'commit_2', 'commit_3'] as TKey[]).map((k, n) => (
                  <Animated.View key={k} entering={FadeInDown.delay(150 + n * 180).duration(350)} style={styles.promise}>
                    <View style={[styles.promiseNum, { backgroundColor: c.accent }]}>
                      <AppText variant="label" color={c.onAccent}>
                        {n + 1}
                      </AppText>
                    </View>
                    <AppText variant="heading" color={c.onInverse} style={{ flex: 1 }}>
                      {t(k)}
                    </AppText>
                  </Animated.View>
                ))}
              </Card>
              {reasons.length || note.trim() ? (
                <Card tone="accent">
                  <AppText variant="caption">{t('remember_why')}</AppText>
                  <AppText weight="medium">
                    {[...reasons.map((r) => t(`why_${r}` as TKey)), note.trim() ? `“${note.trim()}”` : null]
                      .filter(Boolean)
                      .join(' · ')}
                  </AppText>
                </Card>
              ) : null}
              {finish.error ? <AppText color={c.danger}>{finish.error.message}</AppText> : null}
            </StepBody>
          ) : null}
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

function StepBody({ title, body, children }: { title: string; body: string; children: ReactNode }) {
  return (
    <>
      <AppText variant="display" style={{ marginTop: Spacing.sm }}>
        {title}
      </AppText>
      <AppText muted style={{ marginTop: Spacing.sm, marginBottom: Spacing.xl }}>
        {body}
      </AppText>
      <View style={{ gap: Spacing.sm }}>{children}</View>
    </>
  );
}

function Option({
  selected,
  onPress,
  title,
  sub,
  meta,
  badge,
  multi,
}: {
  selected: boolean;
  onPress: () => void;
  title: string;
  sub?: string;
  meta?: string;
  badge: ReactNode;
  multi?: boolean;
}) {
  const c = useTheme();
  return (
    <PressableScale
      haptic
      scaleTo={0.98}
      onPress={onPress}
      accessibilityRole={multi ? 'checkbox' : 'radio'}
      accessibilityState={multi ? { checked: selected } : { selected }}
      aria-checked={selected}
      style={[styles.option, { backgroundColor: c.surface, borderColor: selected ? c.primary : 'transparent' }]}>
      {badge}
      <View style={{ flex: 1, minWidth: 0 }}>
        <AppText weight="medium">{title}</AppText>
        {sub ? <AppText variant="caption">{sub}</AppText> : null}
        {meta ? (
          <AppText variant="label" muted style={{ marginTop: 2 }}>
            {meta}
          </AppText>
        ) : null}
      </View>
      <View
        style={[
          styles.tick,
          multi ? { borderRadius: 8 } : null,
          { backgroundColor: selected ? c.primary : 'transparent', borderColor: selected ? c.primary : c.border },
        ]}>
        {selected ? <Icon name="check" size={14} color={c.onPrimary} /> : null}
      </View>
    </PressableScale>
  );
}

function Badge({ text }: { text: string }) {
  const c = useTheme();
  return (
    <View style={[styles.packIcon, { backgroundColor: c.background }]}>
      <AppText variant="label">{text}</AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  top: { paddingHorizontal: Spacing.lg },
  topInner: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  progress: { flex: 1, flexDirection: 'row', gap: 4 },
  seg: { flex: 1, height: 4, borderRadius: 2 },
  scroll: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.xl, paddingBottom: Spacing.xxl },
  inner: { width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  label: { marginBottom: Spacing.sm },
  stepper: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: Spacing.lg },
  result: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.lg, borderRadius: Radius.md },
  option: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, padding: Spacing.md, paddingRight: Spacing.lg, borderRadius: Radius.md + 4, borderWidth: 1.5 },
  packIcon: { width: 44, height: 44, borderRadius: 22, alignItems: 'center', justifyContent: 'center' },
  tick: { width: 24, height: 24, borderRadius: 12, borderWidth: 1.5, alignItems: 'center', justifyContent: 'center' },
  promise: { flexDirection: 'row', alignItems: 'center', gap: Spacing.md, paddingVertical: Spacing.sm },
  promiseNum: { width: 28, height: 28, borderRadius: 14, alignItems: 'center', justifyContent: 'center' },
  footer: { paddingHorizontal: Spacing.lg, paddingTop: Spacing.md },
});
