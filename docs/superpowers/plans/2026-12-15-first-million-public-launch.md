# First Million Public Launch Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Turn the one-person First Million app into a public App Store / Google Play app. Every user gets a personal plan (periods → goals → tasks in 30-minute slots) built from their own profile and a playbook, plus a weekly AI coach with Free/Plus limits, real subscriptions, open sign-up, account deletion and PDPA-ready consent.

**Architecture:** Keep Expo SDK 58 + Expo Router + TanStack Query + Supabase. Logic that both the app and Edge Functions need (slots, playbooks, plan validation, limits, RevenueCat mapping, coach plan changes) lives in **import-free pure TypeScript files** in `supabase/functions/_shared/`. Jest tests them, the app imports them through the `@shared/*` alias, and Deno imports them by relative path. Edge Functions do every AI call and every limit check. The app never holds an AI or payment secret.

**Tech Stack:** Expo SDK 58, React Native 0.88, Expo Router, TanStack Query 5, Supabase (Postgres + RLS, Auth, Edge Functions on Deno), Anthropic SDK (`claude-sonnet-5-5`, `claude-haiku-5-5`), RevenueCat (`react-native-purchases`), `expo-apple-authentication`, `expo-notifications`, Jest via `jest-expo`.

**Spec:** `docs/superpowers/specs/2026-12-15-first-million-public-launch-design.md`

**Milestones (each one ships working software):**
- **M1 Foundation:** Tasks 1–2
- **M2 Personal plan:** Tasks 3–8
- **M3 Daily use:** Tasks 9–11
- **M4 Coach, payments, accounts:** Tasks 12–16
- **M5 Auto review and release:** Tasks 17–18

## Global Constraints

- Before touching any Expo / React Native API, read `expo` major version (58) and the docs at `https://docs.expo.dev/versions/v58.0.0/` (per `AGENTS.md`). Do not code Expo APIs from memory.
- Install packages only with `npx expo install <pkg>` (dev deps: `npx expo install <pkg> -- --save-dev`). The project uses npm (`package-lock.json`).
- Never create or edit `ios/` or `android/`. Native config goes in `app.json` plugins.
- Routes only in `src/app/`. Components in `src/components/<area>/`, logic in `src/lib/`.
- Every user-facing string goes through `t()` in `src/lib/i18n.tsx`, with both `en` and `th` text.
- Every new table has RLS on, with "own rows only" policies. Tables written only by the service role (`entitlements`, `coach_reviews`) get a select policy only.
- Secrets (`ANTHROPIC_API_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `REVENUECAT_SECRET_KEY`) only in Edge Function secrets. The app only gets `EXPO_PUBLIC_*` keys (Supabase URL + publishable key, RevenueCat public SDK keys).
- Models: plan generation `claude-sonnet-5-5`, coach `claude-haiku-5-5`.
- Free coach limit: **4 per calendar month, Asia/Bangkok (UTC+7)**. Plus: unlimited with a silent fair-use cap of **10 per Bangkok day**.
- Free users get **one** plan generation (at first setup). Plus users can re-tune anytime.
- Prices: **฿99/month (`plus_monthly`), ฿790/year (`plus_yearly`, 7-day free trial)**. Both map to entitlement **`plus`**.
- Defaults: wake **07:00**, bed **23:00**, money goal **1,000,000**, review day **0 (Sunday)**, review notification **19:00**.
- AI-made task times are on **:00 or :30**. A day's AI tasks fill at most **floor(free slots × 0.6)** slots.
- Copy never promises or implies guaranteed income. Use "plan", "structure", "proven paths".
- The AI receives no name and no email. Age is sent as an age range only.
- `CONSENT_VERSION = '2026-12-15'`.
- Before calling any task done: `npx jest`, `npx expo lint`, `npx tsc --noEmit` all pass.

## Review Focus

1. **Bed time after midnight** (wake 08:00, bed 01:00): the waking window wraps past 00:00. Slots 00:00–01:00 belong to the same plan day and show at the end of Today, and reminders for them fire on the next calendar date. Pinned in Task 1 (`wakingSlots wraps past midnight`) and Task 11 (`reminderDates shifts after-midnight tasks to next date`).
2. **AI returns a bad plan:** overlapping tasks, off-grid times, tasks inside work blocks or outside waking hours, too many tasks, periods out of order or past the goal date. Expect: rejected, one retry, then the playbook fallback, and never a half-written plan. Pinned in Task 6 (validation tests) and Task 7 (`save_plan` is one transaction).
3. **Month and day boundaries in Bangkok time:** a review at 02:00 on 1 Jan Bangkok is 19:00 on 31 Dec UTC. The free counter must already be reset. Pinned in Task 12 (`bangkokMonthStart uses UTC+7`).
4. **Very short or very long goal windows:** a goal date 10 days away gives one period that ends on the goal date. A goal date 3 years away stretches the last period to the goal date. A goal date in the past is refused at setup. Pinned in Task 6 (`fallbackPlan fits periods to the goal date`) and Task 4 (`goal date must be after today`).
5. **Plus that expired, was refunded or is on a new device:** `expires_at` in the past means Free. Restore on a new phone brings Plus back. A cancelled subscription stays Plus until it expires. Pinned in Task 12 (`isPlus false after expiry`) and Task 14 (`CANCELLATION keeps plus until expiration`).

---

## File structure

```
supabase/
  migrations/0005_public.sql            profile columns, periods, period_goals, task columns,
                                         entitlements, review_day, save_plan() RPC
  functions/
    _shared/                             pure TS, no imports, tested by Jest
      slots.ts                           48-slot maths
      playbooks.ts                       playbook types + content + pickPlaybook
      plan.ts                            DraftPlan types, validatePlan, fallbackPlan, planSchema
      limits.ts                          isPlus, Bangkok month/day, coachAllowance, canGeneratePlan
      changes.ts                         coach plan-change types + cleanChanges
      revenuecat.ts                      entitlementFromEvent
      progress.ts                        goalProgress, periodMoney, periodStatus (app + coach)
      __tests__/*.test.ts
    generate-plan/index.ts               NEW
    weekly-coach/index.ts                MODIFY
    revenuecat-webhook/index.ts          NEW
    delete-account/index.ts              NEW
src/
  lib/
    queries.ts                           MODIFY: Settings fields, onboarding save
    plan-queries.ts                      NEW: periods, goals, generate, apply changes
    tasks.ts                             MODIFY: Task fields, occursOn with period dates, snapHalfHour
    purchases.ts                         NEW: RevenueCat wrapper + usePlus
    auto-review.ts                       NEW: shouldAutoReview
    reminders.ts                         MODIFY: task reminders + reminderDates
    consent.ts                           NEW: CONSENT_VERSION, legal URLs
  app/
    onboarding.tsx                       MODIFY: new steps, no packs
    plan-ready.tsx                       NEW route
    (tabs)/index.tsx                     MODIFY: slot day
    (tabs)/plan.tsx                      MODIFY: periods + goals (replaces weeks + goals tabs)
    (tabs)/_layout.tsx                   MODIFY: tabs Today · Plan · Money · Settings
    settings.tsx                         NEW: account, review day, delete account, legal
    paywall.tsx                          NEW route wrapping existing PaywallStep
  components/onboarding/{you,day,strengths,habits,consent}-step.tsx   NEW
  components/today/slot-list.tsx         NEW
  components/plan/{period-card,goal-row}.tsx   NEW
  __tests__/*.test.ts
docs/legal/{privacy,terms}.html          NEW: hosted Privacy Policy + Terms
```

---

## M1 Foundation

### Task 1: Test setup and slot maths

**Files:**
- Modify: `package.json` (jest config + `"test": "jest"`), `tsconfig.json` (`"@shared/*": ["./supabase/functions/_shared/*"]`)
- Create: `supabase/functions/_shared/slots.ts`
- Test: `supabase/functions/_shared/__tests__/slots.test.ts`

**Interfaces:**
- Produces (all in `slots.ts`):
  - `type HHMM = string`
  - `type Block = { days: number[]; start: HHMM; end: HHMM; kind: 'work' | 'study' }`
  - `const SLOTS_PER_DAY = 48`
  - `toMin(t: HHMM): number`, `fromMin(m: number): HHMM` (`fromMin(1440)` = `'24:00'` is not allowed, so wrap to `'00:00'`)
  - `onGrid(t: HHMM): boolean`
  - `wakingSlots(wake: HHMM, bed: HHMM): number[]`: slot indexes in day order starting at wake. Wraps past 00:00 when `bed <= wake`.
  - `busySlots(blocks: Block[], weekday: number): Set<number>`
  - `taskSlots(start: HHMM, end: HHMM): number[]`: covers partial slots (09:15–09:45 → [18, 19])
  - `freeSlots(wake: HHMM, bed: HHMM, blocks: Block[], weekday: number, taken?: Set<number>): number[]`
  - `type DaySlot = { index: number; time: HHMM; kind: 'busy' | 'planned' | 'free'; taskId: string | null }`
  - `buildDay(a: { wake: HHMM; bed: HHMM; blocks: Block[]; weekday: number; tasks: { id: string; start_time: string | null; end_time: string | null }[] }): DaySlot[]`: waking slots only, planned beats busy, untimed tasks ignored
  - `slotIndexAt(d: Date): number` (local time)

- [ ] **Step 1: Install Jest.** `npx expo install jest-expo jest @types/jest -- --save-dev`. Follow the v58 Expo unit-testing guide for the `jest` block in `package.json`. Add `moduleNameMapper` for `^@/(.*)$ → <rootDir>/src/$1` and `^@shared/(.*)$ → <rootDir>/supabase/functions/_shared/$1`.

- [ ] **Step 2: Write the failing tests** in `slots.test.ts`:

```ts
test('wakingSlots 07:00–23:00 is 32 slots starting at 14', () => {
  const s = wakingSlots('07:00', '23:00');
  expect(s.length).toBe(32); expect(s[0]).toBe(14); expect(s.at(-1)).toBe(45);
});
test('wakingSlots wraps past midnight', () => {
  expect(wakingSlots('08:00', '01:00')).toEqual([...range(16, 48), 0, 1]);
});
test('taskSlots covers partial slots', () => expect(taskSlots('09:15', '09:45')).toEqual([18, 19]));
test('onGrid', () => { expect(onGrid('09:30')).toBe(true); expect(onGrid('09:15')).toBe(false); });
test('freeSlots removes work blocks only on their days', () => {
  const work: Block = { days: [1], start: '09:00', end: '17:00', kind: 'work' };
  expect(freeSlots('07:00', '23:00', [work], 1).length).toBe(16);
  expect(freeSlots('07:00', '23:00', [work], 0).length).toBe(32);
});
test('buildDay marks planned over busy and skips untimed tasks', () => {
  const d = buildDay({ wake: '07:00', bed: '23:00', weekday: 1,
    blocks: [{ days: [1], start: '09:00', end: '10:00', kind: 'work' }],
    tasks: [{ id: 'a', start_time: '09:30', end_time: '10:30' }, { id: 'b', start_time: null, end_time: null }] });
  expect(d.find((x) => x.index === 18)!.kind).toBe('busy');
  expect(d.find((x) => x.index === 19)!.taskId).toBe('a');
  expect(d.some((x) => x.taskId === 'b')).toBe(false);
});
```
(`range(a, b)` is a test helper.)

- [ ] **Step 3: Run** `npx jest slots`. Expected: FAIL, module not found.
- [ ] **Step 4: Implement `slots.ts`** with the signatures above. The file has no imports.
- [ ] **Step 5: Run** `npx jest slots && npx tsc --noEmit`. Expected: PASS, no type errors.
- [ ] **Step 6: Commit** `git add package.json package-lock.json tsconfig.json supabase/functions/_shared && git commit -m "Add Jest and shared 48-slot maths"`

### Task 2: Database migration for the public version

**Files:**
- Create: `supabase/migrations/0005_public.sql`

**Interfaces:**
- Produces tables and columns (names used by every later task):
  - `settings` + `display_name text default ''`, `role text`, `age_range text`, `wake_time text default '07:00'`, `bed_time text default '23:00'`, `work_blocks jsonb default '[]'`, `skills text[] default '{}'`, `bad_habits text[] default '{}'`, `monthly_income numeric`, `money_goal numeric default 1000000`, `goal_date date`, `playbook_id text`, `playbook_version int`, `consent_version text`, `consented_at timestamptz`, `plan_generated_at timestamptz`, `review_day smallint default 0 check (review_day between 0 and 6)`. Time columns use the same HH:MM check as `tasks.start_time`.
  - `periods(id uuid pk, user_id, seq int, title text, start_date date, end_date date check (end_date >= start_date), money_target numeric null, created_at)`
  - `period_goals(id uuid pk, user_id, period_id uuid → periods on delete cascade, seq int, title text, target int default 1 check (target >= 1), adjust int default 0, source text check in ('ai','playbook','user'))`
  - `tasks` + `period_id uuid null → periods on delete cascade`, `period_goal_id uuid null → period_goals on delete set null`, `source text default 'user' check in ('ai','playbook','user','coach')`, `remind boolean default false`
  - `entitlements(user_id pk → auth.users on delete cascade, plus boolean default false, product_id text, expires_at timestamptz, updated_at)`: select-own policy only
  - RPC `save_plan(p_user uuid, p_from date, p_plan jsonb) returns void`: `security definer`, execute granted to `service_role` only. In one transaction it:
    1. sets `end_date = p_from - 1` on the user's periods that started before `p_from` and end on or after it
    2. deletes the user's periods with `start_date >= p_from` (cascade removes their goals and tasks)
    3. inserts `p_plan.periods[]`, each with `goals[]` and `tasks[]`. A task's `goalSeq` maps to the inserted goal id.
    4. sets `settings.plan_generated_at = now()`

  The JSON shape is `DraftPlan` from Task 6.

- [ ] **Step 1: Write the migration.** Make it safe to run twice, in the style of `0004_coach.sql` (`if not exists`, `drop policy if exists`). End with `notify pgrst, 'reload schema';`.
- [ ] **Step 2: Apply it.** Run it in Supabase SQL Editor, or `npx supabase db push` if the project is linked.
- [ ] **Step 3: Verify** in SQL Editor as the owner:
  - `select save_plan(auth.uid(), current_date, '{"periods":[{"seq":1,"title":"t","start":"2026-12-15","end":"2026-12-21","moneyTarget":null,"goals":[{"seq":1,"title":"g","target":5}],"tasks":[{"title":"x","note":"","category":"client","days":[1],"start":"09:00","end":"09:30","goalSeq":1,"remind":true}]}]}')` creates 1 period, 1 goal and 1 task with `period_goal_id` set.
  - Running it again leaves exactly one of each.
  - The same call made as a normal signed-in user (not service role) fails with permission denied.
- [ ] **Step 4: Commit** `git add supabase/migrations/0005_public.sql && git commit -m "Add public-version schema and save_plan RPC"`

---

## M2 Personal plan

### Task 3: Profile in the app's Settings model

**Files:**
- Modify: `src/lib/queries.ts` (`Settings`, `useSettings`, `OnboardingAnswers`, `useFinishOnboarding`)
- Create: `src/lib/consent.ts`
- Test: `src/__tests__/settings-row.test.ts`

**Interfaces:**
- Consumes: Task 2 columns. `Block`, `HHMM` from `@shared/slots`. `Skill`, `Habit` from `@shared/playbooks` (Task 5. Declare those two union types in `playbooks.ts` now if Task 5 has not run).
- Produces:
  - `Settings` gains `displayName: string; role: Role | null; ageRange: string | null; wake: HHMM; bed: HHMM; workBlocks: Block[]; skills: Skill[]; badHabits: Habit[]; monthlyIncome: number | null; moneyGoal: number; goalDate: string | null; playbookId: string | null; planGeneratedAt: string | null; consentVersion: string | null; reviewDay: number`
  - `type Role = 'student' | 'employee' | 'freelancer' | 'owner' | 'other'`
  - `rowToSettings(row: Record<string, unknown> | null): Settings`: pure. `useSettings` uses it. Defaults come from Global Constraints. Today's fallbacks for missing old columns are kept.
  - `OnboardingAnswers` gains the same profile fields plus `consentVersion: string`. `packs` is removed.
  - `consent.ts`: `CONSENT_VERSION = '2026-12-15'`, `PRIVACY_URL`, `TERMS_URL` (GitHub Pages URLs of `docs/legal/*.html`, set in Task 16)

- [ ] **Step 1: Write failing tests:**
  - `rowToSettings(null)` gives wake `'07:00'`, bed `'23:00'`, moneyGoal `1000000`, reviewDay `0`, skills `[]`
  - a row with `work_blocks: [{days:[1],start:'09:00',end:'17:00',kind:'work'}]` round-trips
  - a row without the 0005 columns keeps `onboarded` and `deadline` working
- [ ] **Step 2: Run** `npx jest settings-row`. Expected: FAIL.
- [ ] **Step 3: Implement.** Extract `rowToSettings` from `useSettings`. `useFinishOnboarding` writes the new columns plus `consented_at = now()`, drops the packs insert, and keeps the starting-savings `nw` entry.
- [ ] **Step 4: Run** `npx jest && npx tsc --noEmit`. Expected: PASS. tsc will flag the onboarding screen until Task 4. If so, keep `packs` optional for this commit and remove it in Task 4.
- [ ] **Step 5: Commit** `git commit -m "Profile fields in Settings" -- src/lib src/__tests__`

### Task 4: Onboarding steps for the profile

**Files:**
- Modify: `src/components/onboarding/onboarding-config.ts`, `src/app/onboarding.tsx`, `src/lib/i18n.tsx`
- Create: `src/components/onboarding/{you-step,day-step,strengths-step,habits-step,consent-step}.tsx`
- Delete: `src/components/onboarding/packs-step.tsx` (and its export). `src/data/default-tasks.ts` keeps only `Category`/`CATEGORIES` (move them to `src/lib/tasks.ts` if nothing else is left).
- Test: `src/__tests__/onboarding-config.test.ts`

**Interfaces:**
- Consumes: `OnboardingAnswers` (Task 3), `CONSENT_VERSION` (Task 3).
- Produces:
  - `STEPS = ['lang','you','focus','first','age','income','grow','finish','savings','day','strengths','habits','why','reminders','consent','commit','features','paywall']`
  - `SKIPPABLE` adds `'day','strengths','habits'` and never contains `'consent'`
  - `validateGoalDate(day: string, today: string): boolean`: true only if after today
  - `ROLES`, `SKILLS: Skill[] = ['ai','coding','content','writing','design','sales','other']`, `HABITS: Habit[] = ['dopamine','distraction','excuses','procrastination','lazy','confidence']`

Steps:
- **you:** name + role pills
- **day:** wake/bed using the existing `time-wheel.tsx`, plus up to 3 work/study blocks (weekday pills + start/end)
- **strengths, habits:** multi-select pills (existing `pill.tsx`)
- **consent:** plain text saying answers are sent to an AI service to build the plan, links to Privacy and Terms, and a checkbox that is required to continue

Each new step's copy is en + th.

- [ ] **Step 1: Write failing tests:**
  - `STEPS` order equals the list above
  - `SKIPPABLE.includes('consent')` is false
  - `validateGoalDate('2026-12-15','2026-12-15')` is false and `validateGoalDate('2026-12-16','2026-12-15')` is true
- [ ] **Step 2: Run** `npx jest onboarding-config`. Expected: FAIL.
- [ ] **Step 3: Implement** the config, the five step components and the wiring in `onboarding.tsx`. The finish step uses `validateGoalDate` to disable Next.
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Manual check.** Run `npx expo start` and go through setup on iOS. The consent step cannot be skipped, skipped steps get defaults, and the `settings` row has the new columns filled in.
- [ ] **Step 6: Commit** `git commit -m "Onboarding collects profile, schedule, strengths, habits and consent" -- src`

### Task 5: Playbooks

**Files:**
- Create: `supabase/functions/_shared/playbooks.ts`
- Test: `supabase/functions/_shared/__tests__/playbooks.test.ts`

**Interfaces:**
- Produces:
  - `type Skill`, `type Habit` (values in Task 4)
  - `type Category = 'deep'|'client'|'work'|'study'|'health'|'life'`: the single source. `src/lib/tasks.ts` re-exports it, replacing the copy in `src/data/default-tasks.ts`.
  - `type Text = { en: string; th: string }`
  - `type TaskTemplate = { title: Text; note: Text; category: Category; days: number[]; minutes: 30 | 60 | 90 | 120 }`: no fixed time. Placement picks the slot.
  - `type PeriodTemplate = { title: Text; days: number; moneyShare: number; goals: { title: Text; target: number }[]; tasks: (TaskTemplate & { goal: number | null })[] }`
  - `type Playbook = { id: PlaybookId; version: number; skills: Skill[]; title: Text; principles: Text[]; periods: PeriodTemplate[]; guardrails: Record<Habit, TaskTemplate[]>; routines: TaskTemplate[] }`
  - `type PlaybookId = 'dev_services' | 'ai_services' | 'content' | 'writing' | 'service_first'`
  - `PLAYBOOKS: Playbook[]` in that order
  - `pickPlaybook(skills: Skill[]): Playbook`: the first playbook in order whose `skills` overlaps the user's skills, else `service_first`
  - `playbookById(id: string): Playbook | undefined`

Content:
- Write `service_first` in full from the founder's `src/data/roadmap.en.ts` / `roadmap.ts`, generalized: no names, places, debts or company names.
- Write the other four in full in the same structure, with 5–8 principles each and Thai text for everything.
- Mark the file header "Draft content: founder to review before launch".
- Routines replace the old packs (morning, evening, health, weekend).
- No real people's names, likenesses or brands.

- [ ] **Step 1: Write failing tests:**
  - `pickPlaybook(['coding','ai'])` gives `dev_services`, `pickPlaybook(['sales'])` gives `service_first`, `pickPlaybook([])` gives `service_first`
  - every playbook has `guardrails` for all 6 habits, 5–8 principles, and at least one period
  - every `Text` in every playbook has non-empty `en` and `th`
  - every playbook's `moneyShare` values sum to ≤ 1
  - every task template's `goal` is null or a valid index into its period's goals
- [ ] **Step 2: Run** `npx jest playbooks`. Expected: FAIL.
- [ ] **Step 3: Implement** the types, content and functions.
- [ ] **Step 4: Run** `npx jest playbooks`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Add five playbooks (draft content)" -- supabase/functions/_shared`

### Task 6: Plan validation and fallback

**Files:**
- Create: `supabase/functions/_shared/plan.ts`
- Test: `supabase/functions/_shared/__tests__/plan.test.ts`

**Interfaces:**
- Consumes: `slots.ts`, `playbooks.ts`.
- Produces:
  - `type PlanProfile = { lang: 'en'|'th'; role: string | null; ageRange: string | null; monthlyIncome: number | null; balance: number | null; moneyGoal: number; goalDate: string; wake: HHMM; bed: HHMM; workBlocks: Block[]; skills: Skill[]; badHabits: Habit[] }`
  - `type DraftTask = { title: string; note: string; category: Category; days: number[]; start: HHMM; end: HHMM; goalSeq: number | null; remind: boolean }`
  - `type DraftGoal = { seq: number; title: string; target: number }`
  - `type DraftPeriod = { seq: number; title: string; start: string; end: string; moneyTarget: number | null; goals: DraftGoal[]; tasks: DraftTask[] }`
  - `type DraftPlan = { periods: DraftPeriod[] }`
  - `type PlanCheck = { ok: true; plan: DraftPlan } | { ok: false; errors: string[] }`
  - `validatePlan(raw: unknown, p: PlanProfile, today: string): PlanCheck`. The rules:
    - JSON shape and types
    - 1–12 periods, contiguous: the first starts on `today`, each starts the day after the previous ends, and the last ends on `goalDate`
    - each period has 1–6 goals and target ≥ 1
    - titles 1–200 characters, notes ≤ 2000
    - times are on grid with start < end, and inside waking slots
    - no overlap with work blocks on any listed weekday, and no overlap between tasks of the same period on a shared weekday
    - per weekday, a period's task slots are ≤ `floor(freeSlots × 0.6)`
    - `goalSeq` refers to a goal in the same period
    - `days` values are within 0–6 and non-empty
  - `fallbackPlan(p: PlanProfile, pb: Playbook, today: string): DraftPlan`: always passes `validatePlan`. Algorithm:
    - lay periods at template length from `today`
    - if templates end before `goalDate`, stretch the last one to `goalDate`
    - if they run past it, scale all lengths by `remaining / total` (min 7 days, or the whole window if shorter), drop periods that no longer fit, and make the last end on `goalDate`
    - `moneyTarget = round(moneyShare × moneyGoal)`
    - place tasks greedily into the earliest contiguous free slots for each listed weekday: period tasks first, then guardrails for the user's habits, then routines
    - skip a task where it doesn't fit, or where adding it would pass the load cap
    - `remind = true` on the first task of each day
  - `planJsonSchema`: the JSON schema object for Claude's structured output, matching `DraftPlan`

- [ ] **Step 1: Write failing tests:**
  - `validatePlan rejects off-grid time` ('09:15')
  - `validatePlan rejects task inside work block`
  - `validatePlan rejects overlapping tasks on a shared weekday`
  - `validatePlan rejects a gap between periods`
  - `validatePlan rejects last period not ending on goal date`
  - `validatePlan rejects more than 60% of free slots`
  - `validatePlan accepts after-midnight task when bed is 01:00` (00:00–00:30)
  - `fallbackPlan fits periods to the goal date`, run for goal dates `today+10` (exactly one period, ending on goal date), `today+90` and `today+1095`
  - `fallbackPlan passes validatePlan` for every playbook × habits `[]` and all six habits
  - `fallbackPlan with no free slots on a weekday places nothing that day` (work 07:00–23:00 on Monday). Expect `validatePlan` ok and no Monday tasks.
- [ ] **Step 2: Run** `npx jest plan`. Expected: FAIL.
- [ ] **Step 3: Implement** `plan.ts`. It imports from `./slots.ts` and `./playbooks.ts` using `.ts` extensions so Deno can load it. Check Jest resolves those. If it doesn't, add `moduleNameMapper` `^(\\.{1,2}/.*)\\.ts$ → $1`.
- [ ] **Step 4: Run** `npx jest`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Plan validation and playbook fallback" -- supabase/functions/_shared package.json`

### Task 7: `generate-plan` Edge Function

**Files:**
- Create: `supabase/functions/generate-plan/index.ts`, `supabase/functions/generate-plan/deno.json` (copy from `weekly-coach`)
- Modify: `supabase/functions/_shared/limits.ts` (create here with `canGeneratePlan` and `isPlus`; Task 12 adds the rest)
- Test: `supabase/functions/_shared/__tests__/limits.test.ts`

**Interfaces:**
- Consumes: `save_plan` RPC (Task 2), `validatePlan`, `fallbackPlan`, `planJsonSchema` (Task 6), `pickPlaybook`, `playbookById` (Task 5).
- Produces:
  - HTTP `POST /functions/v1/generate-plan`, body `{ mode: 'first' | 'retune', lang: 'en'|'th' }`, user JWT required
  - Responses:
    - `200 { periods: number, source: 'ai' | 'playbook' }`
    - `403 { error: 'plus_required' }`
    - `400 { error: 'profile_incomplete' }` (no goal date)
    - `500 { error: 'failed' }`
  - `limits.ts`: `isPlus(e: { plus: boolean; expires_at: string | null } | null, now: Date): boolean` and `canGeneratePlan(a: { plus: boolean; planGeneratedAt: string | null }): boolean`, which is true if Plus or if no plan has been generated yet

Flow:
1. Check auth the same way as `weekly-coach`.
2. Load `settings`, the latest `nw` entry (as balance) and `entitlements` with the service client.
3. Enforce `canGeneratePlan`.
4. Use the playbook from `settings.playbook_id` if set, else `pickPlaybook(skills)`. Store id and version.
5. Call Anthropic `claude-sonnet-5-5` with `planJsonSchema` as structured output. The system prompt holds the playbook as JSON plus the rules from Task 6, the user message holds the profile (no name or email), and the reply is in the user's language.
6. Run `validatePlan`. If it fails, retry once with the errors appended. If it fails again, use `fallbackPlan`.
7. Call `rpc('save_plan', { p_user, p_from: today (Asia/Bangkok), p_plan })`.

- [ ] **Step 1: Write failing tests:**
  - `canGeneratePlan` is true for free + null, false for free + date, and true for plus + date
  - `isPlus` is false when `expires_at` is in the past and true when null with `plus: true`
- [ ] **Step 2: Run** `npx jest limits`. Expected: FAIL. Then implement those two functions and run again. Expected: PASS.
- [ ] **Step 3: Implement** the function.
- [ ] **Step 4: Verify locally.**
  - Start it with `npx supabase functions serve generate-plan --env-file supabase/.env.local`.
  - `curl -X POST <url> -H "Authorization: Bearer <test user JWT>" -d '{"mode":"first","lang":"en"}'` returns 200 and the rows appear in `periods`, `period_goals` and `tasks`.
  - A second call as a Free user returns 403 `plus_required`.
  - With `ANTHROPIC_API_KEY` unset, the call still returns 200 with `source: 'playbook'`.
- [ ] **Step 5: Deploy** `npx supabase functions deploy generate-plan` and set the secret.
- [ ] **Step 6: Commit** `git commit -m "generate-plan Edge Function" -- supabase/functions`

### Task 8: Plan generation in the app and the "plan ready" screen

**Files:**
- Create: `src/lib/plan-queries.ts`, `src/app/plan-ready.tsx`
- Modify: `src/app/onboarding.tsx` (after `useFinishOnboarding`, call generate, then go to `/plan-ready`), `src/lib/tasks.ts`, `src/lib/i18n.tsx`
- Test: `src/__tests__/tasks.test.ts`

**Interfaces:**
- Consumes: `generate-plan` (Task 7).
- Produces:
  - `type Period = { id: string; seq: number; title: string; start_date: string; end_date: string; money_target: number | null }`
  - `type PeriodGoal = { id: string; period_id: string; seq: number; title: string; target: number; adjust: number; source: string }`
  - `usePeriods(): UseQueryResult<Period[]>`, `useGoals(): UseQueryResult<PeriodGoal[]>`
  - `useGeneratePlan(): UseMutationResult<{ periods: number; source: 'ai'|'playbook' }, PlanError, { mode: 'first'|'retune' }>`, which invalidates periods, goals and tasks
  - `class PlanError extends Error { code: 'plus_required' | 'profile_incomplete' | 'failed' }`
  - `Task` gains `period_id: string | null; period_goal_id: string | null; source: string; remind: boolean`
  - `occursOn(task: Task, day: string, periods?: Map<string, Period>): boolean`. A task with a `period_id` only occurs when `day` is within that period's dates.

The plan-ready screen shows: the first period's title and dates, its goals, today's first 3 timed tasks, and the playbook's first 3 principles. A "Start today" button calls `router.replace('/(tabs)')`. If generation returns `plus_required` (a Free user replaying setup), skip it quietly, keep the current plan and go to the tabs. While generating, show a spinner with text. On error, show retry and "use the standard plan" (`mode: 'first'` again; the server falls back on its own).

- [ ] **Step 1: Write failing tests:**
  - `occursOn` is false for a period task on the day after its period ends, and true on the last day
  - a task without a period behaves as before
- [ ] **Step 2: Run** `npx jest tasks`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Manual check.** A new test account goes through setup and lands on plan-ready with real periods. Airplane mode during generation shows retry.
- [ ] **Step 6: Commit** `git commit -m "Generate plan after setup and show plan-ready screen" -- src`

---

## M3 Daily use

### Task 9: Today as a 48-slot day

**Files:**
- Create: `src/components/today/slot-list.tsx`
- Modify: `src/app/(tabs)/index.tsx`, `src/components/today/index.ts`, `src/lib/i18n.tsx`
- Test: `src/__tests__/today-slots.test.ts`

**Interfaces:**
- Consumes: `buildDay`, `slotIndexAt` (Task 1), `occursOn` with periods (Task 8), `Settings.wake/bed/workBlocks` (Task 3).
- Produces: `todaySlots(a: { day: string; now: Date; settings: Pick<Settings,'wake'|'bed'|'workBlocks'>; tasks: Task[]; periods: Map<string, Period> }): { slots: DaySlot[]; nowIndex: number | null }` in `src/lib/tasks.ts`. `nowIndex` is null outside waking hours.

On screen:
- A "Now" card shows the current slot's task, or "Free: pull next task in". That button moves the next unfinished timed task's start to the current slot, keeping its length.
- Below it, rows for each waking slot. A multi-slot task is one tall row.
- Busy slots show "Work" or "Study".
- The existing check-off (`useToggleHabit`), summary tiles and week-day picker stay.
- The old "parts of day" sections are replaced.

- [ ] **Step 1: Write failing tests:**
  - `nowIndex` is null at 23:30 with bed 23:00
  - a period task outside its dates is not in `slots`
  - wake 08:00 / bed 01:00 puts slot 0 after slot 47
- [ ] **Step 2: Run** `npx jest today-slots`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Manual check** on iOS and Android in light and dark mode. Scrolling stays smooth with 32+ rows. The Now card updates at :00/:30 (re-render on a 60-second timer).
- [ ] **Step 6: Commit** `git commit -m "Today shows the day as 30-minute slots" -- src`

### Task 10: Plan tab with periods and goals, and the founder content removed

**Files:**
- Create: `supabase/functions/_shared/progress.ts`, `src/components/plan/period-card.tsx`, `src/components/plan/goal-row.tsx`
- Modify: `src/app/(tabs)/plan.tsx`, `src/app/(tabs)/_layout.tsx`, `src/lib/plan-queries.ts` (`useAdjustGoal`, `useSaveGoal`, `useSavePeriod`), `src/lib/i18n.tsx`
- Delete: `src/app/(tabs)/weeks.tsx`, `src/app/(tabs)/goals.tsx`, `src/components/weeks/*`, `src/components/goals/milestone-*`, `src/components/plan/{phase-card,rule-row}.tsx`
- Move: `src/data/roadmap.ts`, `roadmap.en.ts` → `supabase/scripts/founder-roadmap/` (kept only as a source for playbooks)
- Test: `supabase/functions/_shared/__tests__/progress.test.ts`

**Interfaces:**
- Consumes: `Period`, `PeriodGoal`, `usePeriods`, `useGoals` (Task 8), `useHabitLogs`, `useMoney`.
- Produces (in `_shared/progress.ts`, with its own structural types `{ start_date; end_date }`, `{ id; adjust }`, `{ id; period_goal_id }` and `{ day; kind; amount }` so it has no imports):
  - `periodStatus(p: Period, today: string): 'upcoming' | 'active' | 'done'`
  - `goalProgress(g: PeriodGoal, p: Period, tasks: Task[], logs: { day: string; habit_id: string }[]): { count: number; done: boolean }`: count = logs whose `habit_id` is a task with `period_goal_id === g.id` and whose day is within the period, plus `g.adjust`, floored at 0
  - `periodMoney(entries: MoneyEntry[], p: Period): number`: sum of `biz` entries within the period, inclusive
  - `useAdjustGoal(): mutation({ id, delta: 1 | -1 })` in `src/lib/plan-queries.ts`

Tabs become **Today · Plan · Money · Settings**:
- Settings is created in Task 15. Until then, the Plan tab's existing settings parts (language, deadline, replay setup) stay under the plan.
- Plan shows the money goal with savings progress (from `computeFigures` `nw`), then period cards. The active period opens by default.
- Each goal row has the count/target and +/− buttons. Period money shows `periodMoney / money_target`.
- Users can edit goal titles and targets and add a goal.
- Moving the founder's data into their own account is a manual one-off: generate a plan for the founder's account. No migration code.

Note: the uncommitted changes in `phase-card.tsx` and `rule-row.tsx` predate this plan. Ask the founder before deleting them.

- [ ] **Step 1: Write failing tests:**
  - `periodStatus` on start day is active, on the day after the end is done, and before the start is upcoming
  - `goalProgress` counts only logs inside the period for linked tasks and adds adjust. `adjust -10` floors at 0.
  - `periodMoney` ignores `job` and `nw` and includes both edge days
- [ ] **Step 2: Run** `npx jest progress`. Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS. Also run `grep -rn "khui\|Rangsit\|MacBook\|ShopeePay" src`. Expected: nothing.
- [ ] **Step 5: Commit** `git add -A src supabase/scripts && git commit -m "Plan tab with periods and goals; remove personal roadmap from the app"`

### Task 11: Task editor on the half hour, and task reminders

**Files:**
- Modify: `src/app/task.tsx`, `src/components/task/category-time-card.tsx`, `src/lib/tasks.ts`, `src/lib/reminders.ts`, `src/lib/i18n.tsx`
- Test: `src/__tests__/reminders.test.ts`, add to `src/__tests__/tasks.test.ts`

**Interfaces:**
- Consumes: `Task.remind`, `Settings.wake/bed`.
- Produces:
  - `snapHalfHour(t: HHMM): HHMM`: rounds to the nearest :00/:30, and 23:45 rounds to 23:30 (never 24:00)
  - `reminderDates(tasks: Task[], from: Date, days: number, wake: HHMM, bed: HHMM, periods: Map<string, Period>): { taskId: string; at: Date }[]`: the next `days` days of occurrences for tasks with `remind && start_time`. A start in the after-midnight part of a wrapped window fires on the next calendar date.
  - `applyTaskReminders(list)` cancels the previous task reminders (identified by `data.kind = 'task'`) and schedules the new ones. iOS allows at most 64 pending local notifications, so schedule 7 days ahead and cap at 50.

In the editor:
- The time wheel steps by 30 minutes, and saving snaps both times.
- A "Remind me" switch.
- If the task belongs to a goal, a line shows which goal (read-only).
- After any task save or delete, and on app start, call `applyTaskReminders`.

- [ ] **Step 1: Write failing tests:**
  - `snapHalfHour('09:14')` is `'09:00'`, `('09:15')` is `'09:30'`, `('23:45')` is `'23:30'`
  - `reminderDates shifts after-midnight tasks to next date`: Monday task at 00:30, bed 01:00, fires Tuesday 00:30
  - `reminderDates caps at 50`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS. Manual check in a development build: a reminder set 2 minutes ahead fires.
- [ ] **Step 5: Commit** `git commit -m "Half-hour task times and per-task reminders" -- src`

---

## M4 Coach, payments, accounts

### Task 12: Coach limits by tier, profile-aware coach

**Files:**
- Modify: `supabase/functions/_shared/limits.ts`, `supabase/functions/weekly-coach/index.ts`, `src/lib/queries.ts` (`COACH_WEEKLY_LIMIT` → `useCoachAllowance`), `src/app/coach.tsx`, `src/components/coach/*`, `src/lib/i18n.tsx`
- Test: `supabase/functions/_shared/__tests__/limits.test.ts`

**Interfaces:**
- Consumes: `isPlus` (Task 7), `entitlements` (Task 2), periods/goals (Task 8).
- Produces (in `limits.ts`):
  - `FREE_MONTHLY = 4`, `PLUS_DAILY = 10`, `BKK_OFFSET_MIN = 420`
  - `bangkokMonthStart(now: Date): Date`, `bangkokDayStart(now: Date): Date` (both returned as UTC instants)
  - `type Allowance = { allowed: true; left: number | null } | { allowed: false; reason: 'free_monthly' | 'plus_daily'; nextAt: string }`, where `left` is null for Plus
  - `coachAllowance(a: { plus: boolean; createdAt: string[]; now: Date }): Allowance`
- `weekly-coach` errors become `429 { error: 'limit_reached', reason, next_at }`. The app's `CoachError` gains `reason`.

`weekly-coach` changes:
- Replace the hard-coded `GOAL`, `DEFAULT_DEADLINE` and `STARTING_SAVINGS` with the profile's `money_goal`, `goal_date` and first `nw` entry.
- Add to the stats: the active period (title, dates, goals with progress from `goalProgress` in `_shared/progress.ts`), `bad_habits`, and the playbook's principles.
- Update `SYSTEM` to coach the named bad habits kindly.

The coach screen shows "N of 4 left this month" for Free. At the limit, it shows the date it resets and a "Get Plus" button that opens `/paywall`.

- [ ] **Step 1: Write failing tests:**
  - `bangkokMonthStart uses UTC+7`: `now = 2026-12-31T19:30Z` gives `2026-12-31T17:00Z` (that is 1 Jan 00:00 BKK)
  - Free with 4 reviews this BKK month is not allowed, with `nextAt` = next BKK month start
  - Free with 4 reviews all last month is allowed with `left: 4`
  - Plus with 10 today is not allowed (`plus_daily`), and Plus with 9 is allowed with `left: null`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement** limits, the coach function and the app.
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS. Deploy `weekly-coach`. Manual check: a 5th review in one month as Free shows the limit screen.
- [ ] **Step 5: Commit** `git commit -m "Tiered coach limits and profile-aware coach" -- supabase/functions src`

### Task 13: Apply coach changes in one tap

**Files:**
- Create: `supabase/functions/_shared/changes.ts`
- Modify: `supabase/functions/weekly-coach/index.ts` (schema + `clean()`), `src/lib/plan-queries.ts` (`useApplyChanges`), `src/components/coach/suggestion-card.tsx`, `src/components/coach/review-view.tsx`
- Test: `supabase/functions/_shared/__tests__/changes.test.ts`

**Interfaces:**
- Consumes: `DraftTask` (Task 6), slots (Task 1).
- Produces:
  - `type PlanChange =`
    - `| { op: 'add_task'; task: DraftTask; reason: string }`
    - `| { op: 'move_task'; taskId: string; start: HHMM; end: HHMM; days: number[]; reason: string }`
    - `| { op: 'remove_task'; taskId: string; reason: string }`
    - `| { op: 'set_goal_target'; goalId: string; target: number; reason: string }`
  - `cleanChanges(raw: unknown, ctx: { taskIds: string[]; goalIds: string[]; wake: HHMM; bed: HHMM; blocks: Block[] }): PlanChange[]`: drops unknown ids, off-grid or out-of-window times, and anything past 5 changes
  - `changesJsonSchema`
- The review JSON gains `changes: PlanChange[]`. The existing `suggestions` are still read from old rows.
- `useApplyChanges(): mutation(PlanChange[])` applies each change through supabase-js (RLS protects it). New tasks get `source: 'coach'` and the active `period_id`.

The coach prompt receives the user's current task list with ids. The review screen lists changes with their reasons, has "Apply all" and per-change checkboxes, and shows a toast when they're applied.

- [ ] **Step 1: Write failing tests:**
  - `cleanChanges` drops `move_task` with an unknown id and drops `add_task` at '09:15'
  - it keeps a valid `set_goal_target` and caps the list at 5
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS. Manual check: apply a review's changes and see Today update.
- [ ] **Step 5: Commit** `git commit -m "Coach suggests plan changes the user can apply" -- supabase/functions src`

### Task 14: Subscriptions with RevenueCat

**Files:**
- Create: `src/lib/purchases.ts`, `src/app/paywall.tsx`, `supabase/functions/_shared/revenuecat.ts`, `supabase/functions/revenuecat-webhook/index.ts`
- Modify: `src/components/onboarding/paywall-step.tsx`, `src/components/onboarding/onboarding-config.ts` (remove placeholder `PAYWALL_PRICES` and use offering prices), `src/app/_layout.tsx` (configure on login), `app.json` if the SDK needs a plugin, `src/lib/i18n.tsx`
- Test: `supabase/functions/_shared/__tests__/revenuecat.test.ts`, `src/__tests__/purchases.test.ts`

**Interfaces:**
- Consumes: `entitlements` (Task 2), `isPlus` (Task 7).
- Produces:
  - `entitlementFromEvent(ev: { type: string; app_user_id: string; product_id?: string; expiration_at_ms?: number | null; entitlement_ids?: string[] }): { user_id: string; plus: boolean; product_id: string | null; expires_at: string | null } | null`:
    - `INITIAL_PURCHASE`, `RENEWAL`, `PRODUCT_CHANGE`, `UNCANCELLATION`, `CANCELLATION`, `BILLING_ISSUE`: plus true until expiration
    - `EXPIRATION`: plus false
    - anything else, or an event without the `plus` entitlement: null
  - `purchases.ts`:
    - `configurePurchases(userId: string): void`, using `EXPO_PUBLIC_RC_IOS_KEY` / `EXPO_PUBLIC_RC_ANDROID_KEY` and the Supabase user id as `appUserID`
    - `getPlusOfferings(): Promise<{ monthly: Pkg | null; yearly: Pkg | null }>`
    - `buyPlus(pkg: Pkg): Promise<boolean>`
    - `restorePlus(): Promise<boolean>`
    - `usePlus(): { plus: boolean; loading: boolean }`, which reads the RevenueCat customer info first and falls back to the `entitlements` row
  - `/paywall` route: the existing `PaywallStep` UI with real prices, a trial line on yearly, the auto-renew terms text, and buttons for Restore, Terms and Privacy

The webhook function checks `Authorization: Bearer ${REVENUECAT_WEBHOOK_SECRET}`, then upserts `entitlements` through the service client.

Store and console setup (manual, written as a checklist in the PR):
- Products `plus_monthly` ฿99 and `plus_yearly` ฿790 with a 7-day trial, in App Store Connect and Play Console
- RevenueCat project with entitlement `plus` and a default offering holding both products
- The webhook URL set in RevenueCat
- Small Business Program enrolment on both stores

- [ ] **Step 1: Write failing tests:**
  - `CANCELLATION keeps plus until expiration`
  - `EXPIRATION sets plus false`
  - `TEST event returns null`
  - an event without the `plus` entitlement returns null
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Install and implement.** `npx expo install react-native-purchases`, then build the code above. This needs a development build: `npx eas-cli@latest build --profile development`.
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Sandbox check.**
  - On a development build with an App Store sandbox tester, buy the yearly plan. The `entitlements` row becomes plus within a minute and the coach shows unlimited.
  - Restore works on a second device.
  - A cancelled sandbox subscription expires and the coach returns to the Free limit.
- [ ] **Step 6: Commit** `git commit -m "Plus subscriptions with RevenueCat" -- src supabase app.json package.json package-lock.json`

### Task 15: Open sign-up, Sign in with Apple, Settings and account deletion

**Files:**
- Create: `src/app/settings.tsx`, `supabase/functions/delete-account/index.ts`
- Modify: `src/components/login/login-form.tsx`, `src/app/login.tsx`, `src/app/(tabs)/_layout.tsx` (Settings tab), `app.json` (`ios.usesAppleSignIn: true` + `expo-apple-authentication` plugin), `src/lib/i18n.tsx` (remove the "created in Supabase" hint), `README.md` (setup now enables sign-up)
- Test: `src/__tests__/login-form.test.ts` (pure validator)

**Interfaces:**
- Produces:
  - `validateCredentials(email: string, password: string, mode: 'signin' | 'signup'): 'ok' | 'bad_email' | 'short_password'`. Sign-up needs at least 8 characters.
  - Login screen modes: sign in / create account. Create account uses `supabase.auth.signUp`. Apple uses `expo-apple-authentication` then `supabase.auth.signInWithIdToken({ provider: 'apple', token })`, on iOS only.
  - `delete-account`: `POST` with a user JWT. It deletes the RevenueCat subscriber (`DELETE https://api.revenuecat.com/v1/subscribers/{user_id}` with `REVENUECAT_SECRET_KEY`), then `auth.admin.deleteUser(user_id)`. All tables cascade. Returns 200.
  - `settings.tsx` contains:
    - profile edit (name, role, wake/bed, blocks, skills, habits), which writes `settings`
    - "Re-tune my plan" (Plus) calling `useGeneratePlan({ mode: 'retune' })`
    - review day picker
    - language and reminders (moved from Plan)
    - Manage subscription (`Linking.openURL` to the store's subscription page)
    - Privacy, Terms, Sign out
    - Delete account, behind a two-step confirm, then sign out

Manual dashboard steps (in the README):
- Supabase → turn on "Allow new users to sign up"
- Turn on the Apple provider
- Set email confirmation as preferred

- [ ] **Step 1: Write failing tests:**
  - `validateCredentials('a@b.co','1234567','signup')` gives `short_password`
  - `('a@b','12345678','signup')` gives `bad_email`
  - `('a@b.co','x','signin')` gives `ok`
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Install and implement.** `npx expo install expo-apple-authentication`, then the code above.
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Manual check** in a development build:
  - create an email account, sign out and back in
  - Apple sign-in works on a real device
  - delete account removes the auth user and all rows (check in SQL Editor), and the app returns to login
- [ ] **Step 6: Commit** `git commit -m "Open sign-up, Apple sign-in, settings and account deletion" -- src supabase app.json package.json package-lock.json README.md`

### Task 16: Privacy Policy, Terms and store privacy answers

**Files:**
- Create: `docs/legal/privacy.html`, `docs/legal/terms.html`, `docs/legal/store-privacy.md`
- Modify: `src/lib/consent.ts` (real URLs)

**Interfaces:**
- Consumes: the data list and processors in spec §6.7.
- Produces:
  - Public URLs for both pages (GitHub Pages from `docs/`, or any static host)
  - `store-privacy.md`: the exact answers for Apple's App Privacy questionnaire and Google Play's Data safety form, from spec §6.7

Content of the pages:
- Both pages are in English and Thai, written for PDPA. They cover:
  - what is collected
  - why it is collected
  - where it is stored (the Supabase region)
  - processors: Supabase, Anthropic, RevenueCat, Apple, Google
  - how long data is kept (until account deletion)
  - user rights and how to delete the account in the app
  - a contact email (founder to fill in)
- Terms add: no guaranteed income, not financial advice, and subscription auto-renewal.
- Mark both "Draft: have a Thai lawyer or PDPA service review before launch".

- [ ] **Step 1: Write the pages and checklist.**
- [ ] **Step 2: Publish them.** Turn on GitHub Pages for `docs/` (or another host), open both URLs, and check they load on a phone.
- [ ] **Step 3: Update `consent.ts`.** Check the links open from the consent step, the paywall and Settings.
- [ ] **Step 4: Commit** `git commit -m "Privacy Policy, Terms and store privacy answers" -- docs/legal src/lib/consent.ts`

---

## M5 Auto review and release

### Task 17: Automatic weekly review

**Files:**
- Create: `src/lib/auto-review.ts`
- Modify: `src/app/(tabs)/index.tsx` (trigger on focus), `src/lib/reminders.ts` (weekly notification), `src/app/settings.tsx` (review day already there), `src/lib/i18n.tsx`
- Test: `src/__tests__/auto-review.test.ts`

**Interfaces:**
- Consumes: `Settings.reviewDay`, `useCoachReviews`, `useRequestCoachReview`, `coachAllowance` (Task 12).
- Produces:
  - `shouldAutoReview(a: { now: Date; reviewDay: number; lastReviewAt: string | null; allowed: boolean }): boolean`. It is true when today (local) is the review day at or after 19:00, or a later day in the same week (up to the next review day), when no review exists since the most recent review day at 19:00, and when `allowed` is true.
  - `scheduleReviewNotification(reviewDay: number, lang)`: a weekly local notification at 19:00 on that weekday (`data.kind = 'review'`). Tapping it opens `/coach`.

On Today focus, if `shouldAutoReview`, request a review in the background and show a "Your weekly review is ready" banner that links to `/coach`. Failures stay silent.

- [ ] **Step 1: Write failing tests:**
  - Sunday 18:59, review day 0: false
  - Sunday 19:00 with no reviews: true
  - Tuesday after a missed Sunday: true
  - Tuesday when a review exists from Sunday 20:00: false
  - `allowed: false`: false
- [ ] **Step 2: Run.** Expected: FAIL.
- [ ] **Step 3: Implement.**
- [ ] **Step 4: Run** `npx jest && npx expo lint && npx tsc --noEmit`. Expected: PASS.
- [ ] **Step 5: Commit** `git commit -m "Automatic weekly coach review" -- src`

### Task 18: Release builds and store submission

**Files:**
- Modify: `app.json` (version `1.0.0`, `ios.buildNumber` remote, `ios.infoPlist` usage strings only if a plugin needs them, `ios.config.usesNonExemptEncryption: false`), `eas.json` (env per profile), `README.md` (public setup)
- Create: `docs/launch/store-listing.md` (en + th name, subtitle, description, keywords, what's new, screenshot list, review notes with a demo account)

**Interfaces:**
- Consumes: everything above.
- Produces: a TestFlight build, a Play internal-testing build, and a store listing ready for review.

- [ ] **Step 1: Run** `npx expo-doctor`. Expected: no errors. Fix with `npx expo install --fix`.
- [ ] **Step 2: Set EAS environment variables** for `production` and `preview`: Supabase URL and key, RevenueCat public keys. `npx eas-cli@latest env:create ...`
- [ ] **Step 3: Write `store-listing.md`.**
  - Category Productivity (secondary Lifestyle).
  - Subtitle: "แผนล้านแรก ทีละ 30 นาที" / "Your first million, 30 minutes at a time".
  - No income promises.
  - Screenshots: Today slots, Plan, Coach, Money.
  - Review notes include a demo account with a generated plan.
- [ ] **Step 4: Build.** `npx eas-cli@latest build --profile production --platform all`. Expected: both builds succeed.
- [ ] **Step 5: Submit to testing.** `npx eas-cli@latest submit --platform ios` (TestFlight) and `--platform android` (internal track). Invite 20–50 beta testers.
- [ ] **Step 6: Run the release checklist on a TestFlight build:**
  - sign up → setup → plan-ready → Today slots
  - complete a task → goal progress moves
  - coach review → apply changes
  - 5th free review blocked
  - sandbox purchase → unlimited
  - restore
  - delete account
  - Privacy and Terms links open
  - Thai and English
  - light and dark mode
- [ ] **Step 7: Commit** `git commit -m "Release configuration and store listing" -- app.json eas.json README.md docs/launch`

---

## Not in this plan (from the spec, deliberately later)

Referrals, more playbooks, a home-screen widget, community features, a web app for users, bank connections. Writing the final playbook content and the legal review are the founder's work (Tasks 5 and 16 produce drafts).
