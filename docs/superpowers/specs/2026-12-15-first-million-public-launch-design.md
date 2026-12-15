# First Million: public launch design

Date: 2026-12-15 · Status: draft for approval

First Million is today a one-person app: the founder's own plan for "ล้านแรกก่อน 24" (first ฿1,000,000 before 24). This document describes the version that goes on the App Store and Google Play for anyone, and the business around it. It covers why people need it, the problem, what they want, what the app does, the system design, and how to launch and make money.

Calls marked **(builder's call)** or **(founder's call, proposed)** were not decided in conversation and can be changed.

---

## 1. Why First Million exists

### Who it is for

People who want to make money but do not know how to start. They are stuck on four questions:

1. **What should I do?** (ต้องทำอะไร): which kind of work or business fits me
2. **How do I do it?** (ทำยังไง): the actual steps
3. **What mindset works?** (แนวคิดแบบไหนจะทำให้สำเร็จ): how people who made it think and act
4. **What do I do today?** (แต่ละวันต้องทำอะไร): this morning, this half hour

The first users are likely to be Thai students, interns, young employees and early freelancers (around 18–30) with a skill (AI tools, coding, content, writing…) and no system for turning it into income. This is a starting point, not a limit.

### The real problem

Information is not what is missing. YouTube, TikTok and books are full of success stories and advice. The gap is the step from "this person got rich" to "at 09:00 tomorrow I send 5 DMs". Without that step:

- People consume motivation instead of doing work. Inspiration fades by Monday.
- Big goals ("฿1M") feel too far away to act on, so nothing starts.
- They don't know which path fits their own skills and time, so they jump between ideas.
- Bad habits quietly eat the day: cheap dopamine, distraction, excuses, procrastination, laziness, low confidence.
- No one checks on them. Nobody notices when a week goes by with no progress.

### What they want from the app

- **A clear path** that fits their skills, built on how successful people actually did it
- **A plan that fits their real life:** their wake time, bed time, study or work hours and free time
- **To know what to do right now:** the next half-hour slot, not a vague goal
- **Proof of progress:** money earned, goals hit, days in a row
- **Someone keeping them honest:** a coach that notices drift, names the bad habit and adjusts the plan

### The promise (one line)

> Tell us where you are. First Million turns proven paths to your first million into your own plan: goals for each period, daily tasks in 30-minute slots, and a weekly coach that keeps you on it.

The promise is a **plan and structure, never guaranteed income** (see §8, App Store rules).

---

## 2. What the app does (how it solves the problem)

| Problem | What First Million does |
|---|---|
| "What should I do?" | Setup asks about your strengths and picks a **playbook**: a proven path based on how successful people started (e.g. sell a service before building a product). |
| "How do I do it?" | The playbook is broken into **periods** (e.g. 14–20 Dec, 1–15 Jan 2027), each with concrete **period goals**: "5 client DMs", "build a scaffold app", "first ฿10k from own business". |
| "What do I do today?" | Period goals become **daily tasks** placed into your **48 half-hour slots**, only inside your waking hours and only where you have free time. |
| "What mindset works?" | Each playbook has **principles** (short rules taken from successful people's approaches), shown on the plan and used by the coach. |
| Bad habits | Your honest answers add **guardrails**: e.g. "phone outside the room" for cheap dopamine, "just start for 25 min" slots for procrastination, small early wins for low confidence. |
| Nobody checks on me | The **weekly coach** (AI) reads your week (tasks done, money logged, goals hit, streak) and gives wins, one focus and concrete changes to your plan. |
| No proof of progress | **Money log** and **goal progress** toward the money goal, streaks, and history. |

### Main screens (the public version)

```
┌ Today ──────────────────────┐   ┌ Plan ────────────────────────┐
│ Tue 15 Dec · Day 12 🔥       │   │ Goal ฿1,000,000 by Jan 2029  │
│ Now 09:00–09:30              │   │ ▸ 14–20 Dec  Find first clients│
│  ▶ Send 5 client DMs        │   │    ☑ 5 client DMs  (3/5)      │
│ 09:30 Build scaffold app    │   │    ☐ Scaffold the demo app    │
│ 10:00 (free)                 │   │    ☐ Pick one real problem    │
│ …48 slots, wake → bed        │   │ ▸ 1–15 Jan  First ฿10k        │
│ Coach: "DMs before TikTok"   │   │    ☐ First client  ☐ ฿10k     │
└──────────────────────────────┘   └───────────────────────────────┘
┌ Coach ──────────────────────┐   ┌ Money ───────────────────────┐
│ Week 2 review               │   │ ฿4,500 saved · 0.45% of goal  │
│ Wins · Focus · 3 changes    │   │ + log income / savings        │
│ [Apply changes to my plan]  │   │                               │
│ Free: 3 of 4 left this month│   │                               │
└──────────────────────────────┘   └───────────────────────────────┘
```

Today, Plan, Coach and Money map onto the tabs that already exist (Today, Weeks, Goals, Money, Plan). The builder decides whether to merge Weeks and Goals into one **Plan** tab **(builder's call; merging is proposed)**.

---

## 3. Goals, non-goals, anti-goals

**Goals (launch)**
- Anyone can sign up, finish setup and get a personal plan in about 3 minutes.
- Each plan is made from the user's own data plus a playbook, never from the founder's personal roadmap.
- Daily tasks live in 30-minute slots inside the user's waking window.
- Free and Plus tiers with real in-app subscriptions on iOS and Android.
- Passes App Store and Play review with a proper privacy policy, consent and account deletion.

**Non-goals (launch)**
- Social features, friends, leaderboards
- Bank connections or automatic income tracking (money is entered by hand)
- Investment or trading advice of any kind
- A web version for users (web can stay a dev tool)
- Teams or coaches who are people

**Anti-goals (would be failure even if it works)**
- Promising or implying guaranteed income ("get rich in 30 days")
- Shaming users: the coach is honest but kind
- A plan so packed users fail on day one. Early days must be winnable.
- Users' money and habit data leaking, sold, or used for anything except their plan
- Unlimited AI costing more than Plus earns

---

## 4. Plans and pricing

| | Free | Plus |
|---|---|---|
| Personal plan from setup (periods, goals, daily slots) | ✅ | ✅ |
| Today, Plan, Money, streaks, reminders | ✅ | ✅ |
| Weekly coach reviews | **4 per month** | **Unlimited** (fair-use cap, see §6.4) |
| Apply coach changes to your plan | ✅ | ✅ |
| Re-tune the whole plan (life changed, new goal) | Once at setup | Anytime |

- **Free coach limit: 4 per calendar month.** The founder said "3–5". 4 is one per week, which fits a weekly coach **(founder's call, proposed)**.
- **Prices:** ฿99/month, ฿790/year (about 33% off). These are already on the Pro screen. Offer a **7-day free trial on the yearly plan** **(founder's call, proposed)**.
- Apple's and Google's Small Business Programs take **15%** (not 30%) under $1M/year. Enroll in both.

---

## 5. How a plan is made

### 5.1 Setup inputs (onboarding)

The existing onboarding (lang · focus · first · age · income · grow · finish · savings · packs · why · reminders · commit · features · paywall) is extended to collect:

| Group | Fields | Notes |
|---|---|---|
| You | name, role (student / employee / freelancer / business owner / other), age, email | Email comes from sign-up. Age is stored as birthday or age range (exists today). |
| Money | monthly income, current balance or savings, money goal, goal period (end date) | Income and savings steps exist. Money goal defaults to ฿1,000,000. |
| Your day | wake time, bed time, study/work blocks (days + hours), free time | Sets the waking window and which slots are open. |
| Strengths | AI tools · coding · content · writing · design · sales · other (multi-select) | Chooses the playbook. |
| Honest check | cheap dopamine · distraction · excuses · procrastination · laziness · low confidence (multi-select) | Chooses guardrails and the coach's focus. |
| Why | reasons + note | Exists today. |
| Consent | accept Privacy Policy + Terms, and agree that answers are sent to an AI to build the plan | Required before the plan is generated. |

Steps stay skippable where they are today. Skipped fields get sensible defaults (wake 07:00, bed 23:00).

The **packs** step and `default-tasks.ts` are removed from onboarding. Their routines (morning, evening, health, weekend) become guardrail and routine templates inside each playbook, so they go through the same generation and the same overlap and load checks.

**Replaying setup** (the existing card) lets anyone edit their profile. Generating a new plan from it counts as a re-tune: Free users get one generation in total (at first setup), Plus users can re-tune anytime. `generate-plan` enforces this on the server using `plan_generated_at` and `entitlements`.

### 5.2 Playbooks

A **playbook** is a curated, founder-written path based on how successful people started, for one skill. It is content stored in the app (a TypeScript data file, like `roadmap.ts` today) with an id and version.

Each playbook has:
- `principles`: 5–8 short rules (e.g. "Sell a service before you build a product", "Talk to 10 customers before writing code", "Reach out every day")
- `periods`: an ordered list of period templates. Each has a title, a typical length in days, a money target as a share of the goal, and goal templates (e.g. "Send {n} client DMs", "Ship a demo in 7 days")
- `guardrails`: tasks to add for each bad habit

**Launch set (4):** AI-powered services · Coding / dev services · Content & editing · Writing. "Other" falls back to the general "service first" path. The founder's own 12-week roadmap becomes the first draft of the Content & editing and Coding playbooks, with the personal details removed (names, places, debts).

Playbooks describe **principles and approaches**. They do not use real people's names, likenesses or branding.

### 5.3 Generation (once, at the end of setup)

1. App calls the Edge Function `generate-plan` with the user's id. The server reads the profile from the database and does not trust client input.
2. The function picks the playbook from strengths (or the user's choice) and sends **profile + playbook** to Claude with a strict JSON output schema.
3. Claude returns: periods (dates fitted between today and the goal date), goals per period, and **for each period, a weekly task template**: tasks with weekday and start/end on 30-minute boundaries, only in open slots, linked to that period and, where it applies, to a goal.
4. The function validates the result:
   - dates in order
   - times on :00/:30 and inside the waking window
   - no overlaps
   - no more than N tasks a day (N = free slots × 0.6, so the plan is winnable)

   It then writes rows in one transaction. On invalid output it retries once, then falls back to the playbook template without AI tailoring.
5. The app shows "Your plan is ready" with the first period and today's slots.

After this, the plan is ordinary data: the user can edit, add and delete anything.

**Model:** plan generation uses Claude Sonnet 5.5 (runs once per user, quality matters). The weekly coach stays on Claude Haiku 5.5 (runs often, as today) **(builder's call, proposed)**.

### 5.4 Weekly coach (exists; extended)

The `weekly-coach` Edge Function already loads stats, calls Claude Haiku and stores `coach_reviews` (headline, summary, wins, focus, suggestions). Extend it to:

- include the current period and its goals, the user's bad habits and the playbook principles in the prompt
- return **plan changes** as structured suggestions (add/move/remove a task, adjust a goal) that the app can apply in one tap
- enforce the **tier limit** (§6.4) instead of today's flat 3 per 7 days
- read the goal and goal date from the user's profile (today they are hard-coded to ฿1,000,000 and 2029-01-24)

**Automatic weekly review (founder's call, proposed: the founder did not pick, so this is the recommended option):** each user has a `review_day` (default Sunday). A local notification fires on that day at 19:00. On the first app open on or after it, if there is no review since the review day started, the app requests one automatically. It counts toward the free limit. Users can still ask on demand. No server scheduler is needed.

---

## 6. System design

### 6.1 Architecture

```
 iOS / Android app (Expo SDK 58, Expo Router, TanStack Query)
   │  Supabase Auth (email OTP / password + Sign in with Apple)
   │  Postgres via supabase-js (RLS: own rows only)
   │  RevenueCat SDK (purchase, restore, entitlement "plus")
   ▼
 Supabase
   ├─ Postgres: profiles/settings, periods, period_goals, tasks, habit_logs,
   │            money_entries, coach_reviews, entitlements
   ├─ Edge Functions
   │    generate-plan        → Claude (Sonnet)  writes periods/goals/tasks
   │    weekly-coach         → Claude (Haiku)   writes coach_reviews
   │    revenuecat-webhook   ← RevenueCat       writes entitlements
   │    delete-account       deletes auth user (cascades all rows)
   └─ Secrets: ANTHROPIC_API_KEY, REVENUECAT_WEBHOOK_SECRET (server only)
 Local: expo-notifications for slot reminders; expo-sqlite for offline cache (exists)
```

The stack is kept as is (§9 Approaches).

### 6.2 Data model (changes)

Existing tables kept: `checks`, `habit_logs`, `money_entries`, `settings`, `tasks`, `coach_reviews`. All tables keep RLS "own rows only".

**`settings` → profile fields added**
`display_name text`, `role text`, `wake_time text`, `bed_time text` (HH:MM), `work_blocks jsonb` (`[{days:[1..5], start:'09:00', end:'17:00', kind:'work'|'study'}]`), `skills text[]`, `bad_habits text[]`, `monthly_income numeric`, `balance numeric`, `money_goal numeric default 1000000`, `goal_date date` (replaces the use of `deadline`; keep `deadline` readable for the owner's account), `playbook_id text`, `playbook_version int`, `consent_version text`, `consented_at timestamptz`, `plan_generated_at timestamptz`.

**`periods`** (new)
`id, user_id, seq int, title, start_date, end_date, money_target numeric null, created_at`. Status (upcoming / active / done) is computed from the dates, not stored.

**`period_goals`** (new)
`id, user_id, period_id → periods (on delete cascade), seq int, title, target int default 1, adjust int default 0, source ('ai'|'playbook'|'user')`. Progress and done are computed (see below).

**`tasks`** (exists) adds `period_id uuid null → periods`, `period_goal_id uuid null → period_goals`, `source text default 'user'`, `remind boolean default false`. A task with a `period_id` only shows on Today while that period's dates include the day. Each period has its own weekly template, so tasks switch on and off as periods start and end. Tasks without a period (user routines) show every matching day, as today. Start and end must be on :00 or :30 for tasks made by AI. User-made tasks are snapped to the half hour in the UI. Existing `category`, `days`, `day` are unchanged.

**Goal progress (proposed):** progress = completed occurrences of linked tasks inside the period's dates (`habit_logs` rows) + `adjust` (the user's +/− taps). A goal is done when progress ≥ target. A period is done when its end date passes. Its unfinished goals are shown to the coach. Money targets on periods are computed, not stored: the sum of `biz` entries inside the period's dates.

**Overall money goal (kept from today):** progress toward the ฿1,000,000 goal is the latest `nw` (total savings) entry, as the Goals screen already does. The starting balance from setup becomes the first `nw` entry. Mockups that say "earned" should say "saved" for the overall goal.

**`entitlements`** (new, written only by the service role)
`user_id pk, plus boolean, product_id, expires_at, updated_at`. The app reads its own row. RevenueCat is the source of truth, and the webhook keeps this row in sync, so server functions can check Plus without trusting the client.

The founder's personal `roadmap.ts`, `roadmap.en.ts` and `MILESTONES` content stop being shown to users. For the founder's own account, a one-off migration copies them into `periods`/`period_goals` **(builder's call how)**.

### 6.3 The 48-slot day

- A day is 48 half-hour slots (00:00–24:00). The Today screen shows only the **waking window**, from wake time to bed time (e.g. 07:00–23:00 = 32 slots).
- Each slot is **busy** (a work/study block), **planned** (a task) or **free**.
- The current slot is highlighted. "Now" shows the task in it, or "free" with a button to pull the next unfinished task in.
- Tasks can span several slots (e.g. 09:00–11:00 = 4 slots).
- No new table is needed: slots are computed from `tasks` + `work_blocks` + wake/bed times.

### 6.4 Coach limits and cost control

- **Free:** 4 reviews per calendar month (Asia/Bangkok), counted from `coach_reviews`. The env var becomes `COACH_FREE_MONTHLY_LIMIT=4`.
- **Plus:** "unlimited" with a silent fair-use cap of 10 per day to stop abuse or runaway costs. Real users never hit it **(builder's call, proposed)**.
- The limit is checked server-side against `entitlements`. The rule that only the service role writes `coach_reviews` stays, so the limit can't be dodged.
- Plan re-tune (Plus only) calls `generate-plan` in "re-tune" mode. It keeps done tasks and history and replaces only future periods and goals.

### 6.5 Payments (RevenueCat)

- Products: `plus_monthly` (฿99), `plus_yearly` (฿790, 7-day trial), in App Store Connect and Play Console. Both belong to one entitlement, `plus`.
- `react-native-purchases` (installed with `npx expo install`; needs a development build, not Expo Go). Configure with the Supabase user id as the RevenueCat app user id.
- The Pro screen (already designed) gets real offerings, purchase, **Restore purchases**, and links to Terms and Privacy. Apple requires all three.
- The `revenuecat-webhook` Edge Function verifies the shared secret and upserts `entitlements`.
- The Pro screen appears at the end of setup (exists), when the free coach limit is hit, and from Settings.

### 6.6 Auth

- Open sign-up (today it is turned off in the Supabase dashboard).
- Email + password (exists) or email one-time code, plus **Sign in with Apple** on iOS (recommended for conversion. Apple requires it only if other social logins are offered).
- In-app **Delete account** in Settings, which calls `delete-account`. Apple requires this. All tables cascade on `auth.users` delete. RevenueCat customer data is deleted through its API in the same function.

### 6.7 Privacy and security

Data collected: name, email, age, role, income, savings, money goal, daily schedule, skills, self-reported bad habits, tasks, money entries. This is personal and partly sensitive, so:

- **Privacy Policy + Terms of Use** hosted on a public URL (a simple static page is enough), written for **Thailand's PDPA** and linked in the app, on the store listing and in the consent step.
  - The policy states: what is collected, why (to build and coach your plan), where it is stored (Supabase, region chosen at project setup, ideally Singapore), and who processes it (Supabase, Anthropic for AI, RevenueCat for purchases, Apple/Google).
  - It also covers how long data is kept (until account deletion), the user's rights (access, correct, delete, withdraw consent) and a contact email.
- **Consent step** in onboarding before plan generation: plain words that answers are sent to an AI service to build the plan. Store `consent_version` + `consented_at`.
- **Data minimization:** only send the AI what the plan needs. Name is not required, so it is not sent. Do not ask for exact birthday if an age range is enough.
- **Security:** RLS on every table (exists). AI and webhook keys only in Edge Function secrets. Service-role key never in the app. No personal data in logs or URLs.
- **App Store privacy label:** declare Contact Info (email, name), Financial Info (user-entered), User Content, Identifiers, Purchases. All are linked to the user, none used for tracking. No ad SDKs at launch, so no tracking prompt is needed.
- **Google Play Data safety form:** the same answers.

### 6.8 Notifications

`expo-notifications` (exists, plus `reminders.ts`). Scheduled locally:
- slot reminders for tasks with `remind = true`: a toggle in the task editor. Generation turns it on for the first task of each focused block, and the user can change it.
- a morning "today's plan" note at wake time
- an evening check-in before bed
- "your weekly review is ready" on the user's review day

Users choose these in setup (reminders step exists) and in Settings.

### 6.9 Language

English and Thai (exists, `i18n.tsx`). Playbooks, principles and AI output follow the user's language. The coach already takes `lang`.

---

## 7. Launch plan

### Phase 0: make it public-ready (about 3–5 weeks for one person)
1. Profile fields, periods, period goals, entitlements (migrations `0005+`).
2. Extend onboarding (you, money, day, strengths, honest check, consent).
3. Write 4 playbooks (founder writes the content; this is the product's core value).
4. `generate-plan` Edge Function + "Your plan is ready" screen.
5. Today screen with 48 slots. Plan tab with periods and goals.
6. Coach: tier limits, plan-change suggestions, one-tap apply.
7. RevenueCat + real Pro screen + restore.
8. Auth: open sign-up, Sign in with Apple, delete account.
9. Privacy Policy, Terms, consent, store privacy forms.
10. Remove founder-personal content from user-facing screens.

### Phase 1: beta (2–3 weeks)
- EAS build to **TestFlight** and Play **internal testing**. 20–50 testers from the founder's audience.
- Watch: finishes setup → gets a plan → completes 3 tasks on day 1 → returns on day 7 → uses the coach.
- Fix the worst friction, tune playbooks from real plans.

### Phase 2: public launch
- App Store + Play submission. Category: **Productivity** (secondary: Lifestyle). Age rating 12+ (or 17+ if needed for financial themes, checked at review).
- Store page in Thai and English. Screenshots show Today slots, the plan, the coach and money progress. Subtitle idea: "แผนล้านแรก ทีละ 30 นาที" / "Your first million, 30 minutes at a time".

### Accounts and costs to start
- Apple Developer Program: US$99/year. Google Play: US$25 one-time.
- Supabase: free tier for beta, Pro (about US$25/month) at launch.
- RevenueCat: free until about US$2.5k monthly tracked revenue.
- Anthropic API: pay per use. Haiku coach reviews are cheap per call, while Sonnet plan generation costs more but runs once per user. Check current pricing and set a monthly spend limit in the Anthropic console.

---

## 8. Making money: recommendations

**Store rules that protect revenue**
- Never claim guaranteed earnings. Use "plan", "structure", "proven paths". Apple rejects misleading financial claims.
- The paywall must show price, period, trial terms and auto-renewal, and must have restore and Terms/Privacy links.
- Digital subscriptions must use in-app purchase, so no outside payment links in the app.

**Distribution: the founder story is the marketing**
- The founder is the first user: "I'm building my first million before 24, with the app I built". Post the journey on TikTok / Instagram Reels / YouTube Shorts in Thai (the founder already has video editing skills).
- Build in public: weekly money progress, coach reviews, what worked.
- Waitlist landing page before launch, invite the waitlist to TestFlight.
- Content per playbook ("how to get your first client as a coder") pulls in exactly the right users.

**Metrics to watch (weekly)**
- Activation: % of new users who finish setup and complete 1 task on day 1
- Retention: day 7 and day 30
- Coach: reviews per active user. Free users who hit the limit.
- Conversion: trial starts, trial → paid, free → paid within 30 days
- Revenue: MRR, churn

**Simple revenue math (illustration only)**
1,000 yearly subscribers × ฿790 = ฿790,000/year before the store's 15% cut, so about ฿671,500. Reaching that typically needs tens of thousands of downloads, because only a few percent of free users pay. This is why distribution (content) matters as much as features.

**Later (after launch, not in this scope):** referral (give a month of Plus, get a month), more playbooks, home-screen widget for "now" slot, a community.

---

## 9. Approaches considered

**Where each user's plan comes from**
- *Curated playbooks only:* cheap and controlled, but plans feel generic and every variation is manual work.
- *AI writes everything:* very personal, but uneven quality, higher cost, and vague plans.
- **Chosen: playbook + AI tailoring.** The founder's curated paths (based on how successful people started) are the backbone, and AI fits them to each user's money, time, skills and bad habits. The founder chose to base the plan on users' personal data, and this approach keeps quality under the founder's control.

**When the plan is made**
- **Chosen: once at setup, adjusted weekly by the coach.** It is stored as normal, editable data.
- *Generated live each day:* rejected. It costs more, needs internet, and the plan feels unstable.

**Payments**
- **Chosen: RevenueCat.** One library for iOS and Android, server webhooks, a revenue dashboard, and free at the start.
- *StoreKit / Play Billing directly:* no fee, but you build and maintain receipt validation and renewal handling yourself. Revisit only if the fee matters.

**Stack**
- **Chosen: keep Expo + Supabase + Claude Edge Functions** (already built and working).
- *Rebuild on another backend:* rejected. Weeks of work for no user benefit.

---

## 10. Decisions log

**Decided by the founder**
- Target user: people who want to make money but don't know what to do, how, what mindset, and what to do daily. They follow a plan based on successful people's approaches.
- The plan is built from personal data: profile, money, daily schedule, strengths, bad habits. A privacy policy is required.
- Free = limited coaching (3–5). Plus = unlimited coaching.
- 48 half-hour slots from wake to bed. Weekly coach. Period goals with date ranges.

**Proposed (founder to confirm)**
- Free limit = 4 per calendar month. Prices ฿99/month, ฿790/year, 7-day trial on yearly.
- 4 launch playbooks. Productivity category.

**Left to the builder**
- Merging Weeks + Goals into one Plan tab and other tab layout
- Exact prompts and JSON schemas, the validation rules' numbers, the fair-use cap
- Migration of the founder's personal roadmap into their own account
- Offline caching details, notification copy, screen visuals (follow the existing design system in `constants/theme.ts` and `components/ui.tsx`)
