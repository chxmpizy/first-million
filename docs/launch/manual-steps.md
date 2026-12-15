# Manual launch steps (founder)

## Database

- Run `supabase/migrations/0005_public.sql` in the Supabase SQL Editor (safe to run more than once).
- Then run `supabase/migrations/0006_plan_generations.sql` (safe to run more than once). It adds `plan_generations` (the server's count of plan builds; users can read but never write it), backfills one row for every user who already has `settings.plan_generated_at`, and replaces `save_plan` with a 4-argument version (`p_plus`). **Deploy the updated `generate-plan` right after**: the old function calls the 3-argument `save_plan`, which no longer exists.

## Onboarding check

Run `npx expo start`, open on iOS and go through setup (also try the replay entry from Plan → Settings):

- The new steps appear in order: name + role (after language), schedule (wake, bed, up to 3 work/study blocks), strengths, habits, then consent before the commit step.
- Consent has no Skip, and Continue stays disabled until the checkbox is ticked. Check that the Privacy / Terms links show and open the published pages.
- Schedule step: add a block, set "To" at or before "From" (or untick every day): an inline error shows under the block and Continue is disabled until it is fixed (same in Settings → Edit profile, where Save is disabled).
- Skip the schedule, strengths and habits steps: the plan should use wake 07:00, bed 23:00, no blocks, no skills, no habits. The name may be left empty.
- A goal date of today or earlier keeps Continue disabled on the finish step.
- After finishing, the `settings` row in Supabase has the new columns filled in (display_name, role, age_range, wake_time, bed_time, work_blocks, skills, bad_habits, monthly_income, money_goal, goal_date, consent_version, consented_at). No starter tasks are inserted any more.

## generate-plan Edge Function

Deploy and set the secret (from the repo root):

```bash
npx supabase functions deploy generate-plan
npx supabase secrets set ANTHROPIC_API_KEY=<your key>   # skip if already set for weekly-coach
```

Redeploy `generate-plan` with this build: it now accepts `playbook: true` ("Use the standard plan" saves the playbook plan without the AI); the old function ignores the field and runs the AI again.

Checks (local: `npx supabase functions serve generate-plan --env-file supabase/.env.local`, URL `http://localhost:54321/functions/v1/generate-plan`; deployed: `https://<project>.supabase.co/functions/v1/generate-plan`). Use a test user who finished onboarding (goal date set):

```bash
curl -X POST <url> -H "Authorization: Bearer <test user JWT>" -H "Content-Type: application/json" \
  -d '{"mode":"first","lang":"en"}'
```

- Returns `200 {"periods": N, "source": "ai"}` and rows appear in `periods`, `period_goals` and `tasks`, one row in `plan_generations`, and `settings.plan_generated_at`, `playbook_id`, `playbook_version` are set.
- A second call as a Free user returns `403 {"error":"plus_required"}`, also after clearing `settings.plan_generated_at` (the limit counts `plan_generations` rows, which the user cannot change).
- As Plus (an `entitlements` row with `plus = true`): three calls in one Bangkok day succeed, the fourth returns `429 {"error":"limit_reached","reason":"plan_daily","next_at":"<next 00:00 Bangkok as UTC>"}` before any AI call.
- Change the user's skills (Settings → Edit profile), then rebuild as Plus: `settings.playbook_id` follows the new skills.
- A user with `settings.consent_version` null returns `400 {"error":"profile_incomplete"}`.
- With `ANTHROPIC_API_KEY` unset (remove it from the env file for a local run), the first call for a fresh user still returns `200` with `"source": "playbook"`.
- A user with no goal date returns `400 {"error":"profile_incomplete"}`; no token returns `401`.

## Plan-ready check

Needs the generate-plan function deployed (see above). Run `npx expo start`, open on iOS with a fresh test account:

- Finish setup. A spinner with "Building your plan" shows (it may take a minute or two), then "Your plan is ready" lists the first period with its dates, its goals, up to 3 timed tasks for today and up to 3 playbook principles. "Start today" opens the tabs.
- Switch the app to Thai before setup: every string on the screen is Thai, including the principles.
- Turn on airplane mode before the last setup step finishes: the screen shows "We couldn't build your plan" with "Try again" and "Use the standard plan". Turn the network back on and tap either: the plan appears.
- As a Free user who already has a plan, replay setup (Plan → Settings): after saving, the tabs open straight away and the current plan is unchanged (no error shown).
- As Plus, re-tune a fourth time in one day: the screen says "You've rebuilt your plan a lot today" with the date it is possible again, and "Go to the app" keeps the current plan. Check the Thai copy too.
- Today tab: a task from a generated period shows only on days inside that period.

## Today view check

Device check (iOS and Android, light and dark mode), with a generated plan:

- Today shows a "Now" card, then one row per waking 30-minute slot. A task longer than 30 minutes is one tall row; work/study blocks show "Work" / "Study".
- In a free slot the Now card says "Free: pull next task in"; the button moves the next unfinished timed task to the current slot, same length.
- The Now card updates at :00 and :30 without leaving the screen (60-second timer).
- Scrolling stays smooth with 32+ rows.
- With wake 08:00 and bed 01:00, the 00:00-01:00 slots appear at the end of the day.
- With wake 08:00 and bed 01:00, open Today at 00:30: it still shows the previous date (the week picker, tiles and Now card are for that day, Now is in the 00:30 slot). At 01:00 or later it shows the new date.
- Ticking a task, the summary tiles, history card and week-day picker still work; tasks without a time are listed under "Anytime".

## Plan tab check

Device check (iOS and Android, light and dark mode), with a generated plan:

- The tab bar shows Today, Plan and Money only. The Weeks and Goals tabs are gone.
- Plan opens with the money goal card (savings now, percent of the goal, days left), then one card per period. The active period is open; tap a header to open or close another.
- Each goal shows count/target and a bar. Tick tasks linked to a goal on Today: its count goes up. The + and - buttons change the count by one; it never goes below 0, and the change stays after a restart.
- Period money shows business income logged inside the period's dates against its target ("Set an income target" appears when there is none). Job and savings entries do not count.
- Edit a goal's title and target, add a goal, and edit a period's income target. All persist.
- Language, replay setup, goal date and Sign out are still at the bottom of Plan (until Settings exists).
- Fresh account with no plan: Plan shows "No plan yet" and "Set up my plan", which opens the plan builder.
- Search the built app text for the founder's personal roadmap (weeks, milestones, phases, rules): none appear in English or Thai.

Founder one-off (not code): to get your own plan, sign in as yourself, finish setup so your profile is saved, and let setup generate the plan (or replay setup under Plan > Settings as a Plus user). The old personal roadmap is kept only as a writing source in `supabase/scripts/founder-roadmap/`.

## Task reminder check

Device check (iOS and Android; a development build, Expo Go cannot show local notifications on Android):

- Open a task, set a start time 2 minutes from now, turn on "Remind me", save. The OS asks for notification permission once. The reminder fires 2 minutes later with only the task title (no body, no money figures).
- Edit that task to start 5 minutes later: the old reminder does not fire, a new one fires at the new time.
- Delete the task before it fires: nothing fires.
- Turn "Remind me" off: nothing fires. With no start time the switch is disabled.
- The three daily reminders (morning / day / evening) still fire after saving task reminders, and changing them in setup does not remove task reminders.
- Times typed off the half hour (09:14) are saved as 09:00; 23:45 saves as 23:30.
- Wake 08:00, bed 01:00: a 00:30 task reminder fires after midnight on the next calendar date.
- A task that belongs to a goal shows "Goal: ..." in the editor (read-only).
- Force-quit and reopen the app: pending reminders are still correct (rescheduled on start).

## weekly-coach Edge Function (tiered limits)

Deploy (from the repo root). Needs `0005_public.sql` (entitlements, periods) to be run first:

```bash
npx supabase functions deploy weekly-coach
npx supabase secrets unset COACH_WEEKLY_LIMIT   # optional: no longer read
```

Limits (Asia/Bangkok calendar, counted from saved reviews in `coach_reviews.created_at`): Free 4 per month, Plus 10 per day (silent fair use). A failed AI call does not count.

Checks, with a test user who finished setup:

- Free user: the coach screen shows "N of 4 left this month". Ask for 4 reviews; the count goes 3, 2, 1, 0.
- **A 5th review in the same month as Free shows the limit screen**: "You have used this month's free reviews", the date of the 1st of next month, and "Get Plus" (opens the Plus screen; a "coming soon" placeholder until Task 14).
- To test the server directly: with 4 rows for the user in `coach_reviews` this Bangkok month, `curl -X POST <url>/functions/v1/weekly-coach -H "Authorization: Bearer <test user JWT>" -H "Content-Type: application/json" -d '{"lang":"en"}'` returns `429 {"error":"limit_reached","reason":"free_monthly","next_at":"<1st of next month 00:00 Bangkok as UTC>"}` and no new row.
- Plus user (insert an `entitlements` row with `plus = true`, `expires_at` in the future): no count is shown; the 11th review in one Bangkok day returns `reason: "plus_daily"` and the screen says when reviews are back. Set `expires_at` in the past: the user is Free again.
- The review talks about the user's own money goal and goal date, the active plan period and its goals, and (kindly) the bad habits they picked in setup. Check the saved `stats` JSON: it has `active_period`, `bad_habits`, `principles`, and no name or email.
- Both languages: switch to Thai and check the count, limit card and button text.

## weekly-coach: plan changes (Task 13)

Redeploy the function (it now returns `changes` instead of 3 `suggestions`):

```bash
npx supabase functions deploy weekly-coach
```

Device check with a generated plan (iOS and Android):

- Ask for a new review. Under "Suggested plan changes" each change shows its kind (Add task / Move task / Remove task / Change goal target), the task or goal, the new time and days (a moved repeating task lists the days it changes on), and the coach's reason. At most 5 changes.
- The saved row in `coach_reviews.review` has `changes` (and `suggestions: []`). Every `taskId` / `goalId` in it is one of the user's own ids; times are on :00 / :30 inside waking hours. `stats` holds no task ids, name or email.
- Untick one change: the button reads "Apply N selected". Tap "Apply all" (or the selected button): a "Plan updated: N applied" note shows for a few seconds and each applied row shows "Applied".
- **Apply a review's changes and see Today update**: open Today, the added task appears in its slot on its days (source `coach`, `period_id` = the active period), a moved task sits at its new time, a removed task is gone, and a changed goal target shows on Plan. Task reminders follow the new times.
- Reopen the coach screen: applied changes still show "Applied" and can't be applied twice.
- Make one change fail (for a review with a move or remove plus another change, delete that task in the Supabase table editor first, then apply all): an alert says which change failed, the changes before it stay applied, nothing after it runs, and the screen matches the database.
- An older review (from before this change) still shows its "Suggested tasks" cards with "Add to my list".
- Both languages: switch to Thai and check the change labels, buttons and note.

## Plus subscriptions (RevenueCat, Task 14)

Purchases need a development build (Expo Go and web show "Subscriptions aren't available"). The `development` EAS profile has `developmentClient: true`, which needs `expo-dev-client`: run `npx expo install expo-dev-client` first if it is not in `package.json` yet.

### Store products

- **App Store Connect:** one subscription group "First Million Plus" with auto-renewable subscriptions `plus_monthly` (฿99 / 1 month) and `plus_yearly` (฿790 / 1 year) with an introductory offer: **free trial, 1 week** (7 days). Fill in localized names (en + th), review screenshot and review notes. Create an In-App Purchase key (for RevenueCat) and an App Store Connect API key if RevenueCat asks for one.
- **Play Console:** subscriptions `plus_monthly` (base plan monthly, ฿99, auto-renewing) and `plus_yearly` (base plan yearly, ฿790) with an offer: **free trial 7 days**, eligibility "new customer acquisition". Link a Google Cloud service account to RevenueCat.
- **Small Business Program:** enrol on the App Store (developer.apple.com/app-store/small-business-program) and turn on the 15% service fee tier on Play (it applies automatically to the first US$1M per year once you accept the terms in Play Console).

### RevenueCat dashboard

- Project "First Million" with an App Store app (bundle id `com.firstmillion.app`) and a Play Store app (package `com.firstmillion.app`).
- Products `plus_monthly` and `plus_yearly` imported for both stores.
- Entitlement identifier **`plus`**, attached to all four store products.
- Offering marked **Current** (default) with two packages: **Monthly** (`$rc_monthly` → `plus_monthly`) and **Annual** (`$rc_annual` → `plus_yearly`). The app reads `offering.monthly` / `offering.annual` and shows the store's own prices.
- Restore behaviour: keep the default "Transfer to new App User ID". On a TRANSFER webhook the server sets `plus = false` for the `transferred_from` users and reads each `transferred_to` user's `plus` entitlement from the RevenueCat API (`GET /v1/subscribers/{id}`). This needs the `REVENUECAT_SECRET_KEY` secret (the same one delete-account uses); without it the transfer only removes Plus from the old user and logs "REVENUECAT_SECRET_KEY not set".
- Public SDK keys (Project settings → API keys): put them in `.env` (and in EAS environment variables for builds):

```bash
EXPO_PUBLIC_RC_IOS_KEY=appl_xxxxxxxx
EXPO_PUBLIC_RC_ANDROID_KEY=goog_xxxxxxxx
```

  Without them the app still runs; the Plus screen says subscriptions aren't available.

### revenuecat-webhook Edge Function

Pick a long random secret (for example `openssl rand -hex 32`), then from the repo root:

```bash
npx supabase secrets set REVENUECAT_WEBHOOK_SECRET=<secret>
npx supabase functions deploy revenuecat-webhook --no-verify-jwt
```

`--no-verify-jwt` is needed because RevenueCat does not send a Supabase JWT; the function checks the shared secret itself.

In RevenueCat → Integrations → Webhooks → Add:

- URL: `https://<project-ref>.supabase.co/functions/v1/revenuecat-webhook`
- Authorization header value: `Bearer <secret>` (RevenueCat sends it verbatim; include the word `Bearer`)
- Environment: both sandbox and production; events: all.

Checks:

- "Send test event" in RevenueCat: the delivery shows `200 {"ignored":"event"}`.
- `curl -X POST <url> -H "Authorization: Bearer wrong" -d '{}'` returns `401`. With the secret unset the function returns `500 {"error":"failed"}` (the log says which secret is missing).
- A webhook for a user id that is not a UUID (anonymous `$RCAnonymousID:...`) returns `200 {"ignored":"event"}` and writes nothing.
- TRANSFER: buy Plus as user A on a sandbox device, sign in as user B on the same store account and tap Restore purchases. Within a minute A's `entitlements` row has `plus = false` and B's row has `plus = true` with the same `expires_at` as A had.

### Sandbox checks (device, development build)

- **App Store sandbox:** sign in as a sandbox tester (Settings → Developer → Sandbox Apple Account). Finish setup or open the coach limit card → "Get Plus". The Plus screen shows the store prices (no hard-coded ฿), "7-day free trial, then ฿790.00 a year" on Yearly, the auto-renew terms, and Restore purchases, plus Terms / Privacy links (check they show and open the published pages).
- Buy Yearly. Within a minute the user's `entitlements` row has `plus = true`, `product_id = plus_yearly` and `expires_at` in the future, and the coach shows no "N of 4 left" count (unlimited).
- On a second device signed in to the same First Million account, open the Plus screen → Restore purchases: "Plus is active again" and the coach is unlimited.
- Cancel the sandbox subscription (Settings → Apple Account → Subscriptions). A CANCELLATION webhook arrives and the row stays `plus = true` until `expires_at`. After the sandbox period ends (yearly = 1 hour in sandbox), EXPIRATION sets `plus = false` and the coach returns to "N of 4 left this month".
- Cancel the purchase sheet: nothing changes and no alert shows. Ask to Buy / pending payments show "waiting for approval".
- **Play:** repeat with a license tester account on an internal testing track build.
- Thai: switch language and check every line on the Plus screen and the last setup step.

## Accounts: open sign-up, Apple, Settings, account deletion (Task 15)

### Supabase dashboard

- **Authentication → Sign In / Providers:** turn **on** "Allow new users to sign up".
- **Email provider:** keep it on and turn **on** "Confirm email" (preferred). After creating an account the app says "Check your email…" and switches to Sign in. Set **Authentication → URL Configuration → Site URL** to a page you control (for example the hosted privacy page from Task 16) so the confirmation link lands somewhere sensible.
- **Reset password email template** (Authentication → Emails → Templates → Reset password): the app resets passwords with a code, so the template must show the code. Put `{{ .Token }}` in the body, for example: `<p>Your First Million password reset code: <strong>{{ .Token }}</strong></p><p>Enter it in the app. If you didn't ask for this, ignore this email.</p>`. You can keep or drop the `{{ .ConfirmationURL }}` link (the app does not use it).
- **Apple provider:** turn it on and add `com.firstmillion.app` to **Client IDs** (add `host.exp.Exponent` too only if you test in Expo Go). Native iOS sign-in needs no OAuth secret key.

### Apple Developer

- Identifiers → App ID `com.firstmillion.app` → enable **Sign in with Apple** (`app.json` already sets `ios.usesAppleSignIn` and the `expo-apple-authentication` plugin; EAS syncs the capability on the next build).

### delete-account Edge Function

From the repo root:

```bash
npx supabase functions deploy delete-account
npx supabase secrets set REVENUECAT_SECRET_KEY=sk_xxxxxxxx   # RevenueCat → Project settings → API keys → secret key (v1)
```

- Without `REVENUECAT_SECRET_KEY` the function still deletes the account and logs "REVENUECAT_SECRET_KEY not set, skipping RevenueCat delete".
- If RevenueCat answers with an error other than 404 the account is still deleted (the user's right to delete comes first); the log line `RevenueCat delete failed, user …` names the user id. Delete that customer by hand in the RevenueCat dashboard.
- The function only deletes the user named by the caller's JWT. Check: `curl -X POST https://<project-ref>.supabase.co/functions/v1/delete-account` with no token returns `401`.
- Run `deno check supabase/functions/delete-account/index.ts` before deploying (Deno was not available when this was written).

### Device checks (development build: `eas build --profile development`, Apple sign-in needs a real iPhone)

- Tabs read Today · Plan · Money · Settings. Plan no longer shows language, replay, goal date or sign out.
- **Create account** with a new email: with "Confirm email" on, the app asks you to check your email; confirm, then sign in. A password under 8 characters shows "Use at least 8 characters…"; `a@b` shows "Enter a valid email address".
- Sign out (Settings → Sign out → confirm): the login screen shows; sign back in with the same account and your data is there.
- **Sign in with Apple** on a real iPhone: the Apple sheet opens, after confirming the app signs in (a new user goes to setup). Cancel the sheet: no error shows. The button does not appear on Android or web.
- Settings → Edit profile: change wake/bed, a block, skills and habits, save; the `settings` row in Supabase has the new values. Goal date: a date today or earlier keeps Save disabled.
- Weekly review day: tap a day; `settings.review_day` changes (0 = Sunday).
- Daily reminders: change a time, Save; the reminder fires at the new time.
- Re-tune my plan: as Free it opens the Plus screen; as Plus it asks to confirm, then rebuilds the plan from today.
- Manage subscription opens the App Store / Google Play subscription page.
- Check the Privacy / Terms rows show in Settings and open the published pages.
- **Delete account:** Settings → Delete account → read the warning → Delete my account → confirm. The app returns to login. In the SQL Editor, `select count(*) from auth.users where id = '<user id>'` is 0 and every table (`settings`, `tasks`, `checks`, `habit_logs`, `money_entries`, `coach_reviews`, `periods`, `period_goals`, `entitlements`) has no rows for that id. With RevenueCat set up, the customer is gone from the RevenueCat dashboard. Signing in again on the same phone as another user never shows the old user's Plus. After sign-out or deletion no task reminders fire (they carry task titles), the daily reminders are off until set again, and the next account's setup starts blank (no age / income prefill); the language choice stays.
- **Forgot password:** on Sign in tap "Forgot password?", enter the account email, tap "Send code". The email arrives with a 6-digit code (needs the template above). Enter the code and a new password (8+ characters), tap "Set new password": you are signed in. Sign out and sign in with the new password. A wrong or old code shows "That code is wrong or has expired"; a short password shows the 8-character message.
- **Delete account with an expired access token:** leave the app in the background for over an hour (or shorten the JWT expiry in Supabase), then delete the account. The app refreshes the session and the account is really deleted (check `auth.users`), it never just signs out.
- Thai: switch language and check the login modes (including Forgot password), Settings, profile editor and delete confirmation.

## Publish legal pages (Task 16)

The Privacy Policy and Terms of Use are `docs/legal/privacy.html` and `docs/legal/terms.html`. The app already links to these URLs (`src/lib/consent.ts`):

- Privacy Policy: `https://chxmpizy.github.io/first-million/legal/privacy.html`
- Terms of Use: `https://chxmpizy.github.io/first-million/legal/terms.html`

1. **Fill in the placeholders** in both pages (search for `[`): your name or business name, a contact email (a dedicated address, not your personal one), the Supabase region (Supabase dashboard → Project Settings → General), and the backup, log and Anthropic retention notes. Remove the `[LAWYER: ...]` notes once answered.
2. **Decide where to host.** Free GitHub Pages needs the repo `chxmpizy/first-million` to be **public** (private repos need a paid plan). If you do not want the code public, host the two files anywhere static (Netlify, Cloudflare Pages, Vercel, a small separate public repo) and change `PRIVACY_URL` / `TERMS_URL` in `src/lib/consent.ts` and the URLs in `docs/legal/store-privacy.md`.
3. **GitHub Pages:** merge to `master`, then GitHub → repo Settings → Pages → Source "Deploy from a branch", branch `master`, folder `/docs` → Save. Wait a minute or two. Note: this publishes everything under `docs/` (including `docs/superpowers/` plans and specs and this file); that is fine only if you are happy for them to be public, otherwise use a separate host as in step 2.
4. **Check on a phone:** open both URLs in mobile Safari and Chrome. Both load, the English / ภาษาไทย buttons jump to each section, Thai text renders, the draft banner shows, and the cross-links between the two pages work. Also open `.../privacy.html#delete-en` (Google Play's account-deletion link).
5. **Check in the app:** the Privacy / Terms links open from the consent step, the paywall and Settings.
6. **Lawyer review:** have a Thai lawyer or PDPA service review both pages and `docs/legal/store-privacy.md` (lawful bases, cross-border transfer, minimum age 13+ vs 18+, liability clause). Then remove the "Draft" banners and update the "Last updated" date. If the review changes what users agree to, bump `CONSENT_VERSION` in `src/lib/consent.ts`.
7. **Store forms:** fill in App Store Connect → App Privacy and Play Console → Data safety exactly as in `docs/legal/store-privacy.md`, and set the Privacy Policy URL (and Terms URL in App Store Connect) on both listings.

## Auto weekly review check (Task 17)

On a real phone (notifications do not work in Expo Go on every OS; use a development build):

1. Settings → review day: pick today's weekday. Allow notifications when asked (via the daily reminders switch in Settings if needed). A notification "Your weekly review is ready" arrives every week at 19:00 on that day; it carries no figures or personal data. Tapping it (also from a closed app) opens the Coach screen.
2. After 19:00 on the review day (or any later day that week) with no review since, open Today. A review is requested in the background and a "Your weekly review is ready" banner appears; tapping it opens Coach. It happens at most once per app launch. Opening Today before 19:00 on the review day, or after a review already exists since the last review day at 19:00, does nothing.
3. Free user with all 4 reviews of the month used: nothing happens, no error shown. Offline: nothing happens, no error shown.
   A brand-new account set up after the last review day at 19:00 gets no automatic review until the next one. Sign out and sign in as another user in the same app session: the new user can still get their automatic review (and never sees the previous user's banner).
4. Changing the review day replaces the old notification (no two review notifications). Sign out: all notifications are cancelled; sign in again: the review notification returns once Settings load.
5. The daily reminders switch and task reminders keep working next to it (all three kinds fire).

## Release (Task 18)

Do these in order. Everything here talks to Expo, Apple, Google or Supabase, so it is yours to run. Use `npx eas-cli@latest` for every EAS command. Run `npx eas-cli@latest login` once first.

### 0. Blockers to clear before you submit

- **Deploy all four Edge Functions**, and run `deno check` on each first:

  ```bash
  for f in generate-plan weekly-coach revenuecat-webhook delete-account; do deno check supabase/functions/$f/index.ts; done
  npx supabase functions deploy generate-plan
  npx supabase functions deploy weekly-coach
  npx supabase functions deploy revenuecat-webhook --no-verify-jwt
  npx supabase functions deploy delete-account
  ```

  Secrets: `ANTHROPIC_API_KEY`, `REVENUECAT_WEBHOOK_SECRET`, `REVENUECAT_SECRET_KEY` (see the sections above).
- **Apply migrations `0005_public.sql` then `0006_plan_generations.sql`** to the live Supabase project (SQL Editor, safe to re-run), and deploy the updated `generate-plan` straight after 0006 (see Database above). Also redeploy `revenuecat-webhook` (TRANSFER handling) and `weekly-coach` (no raw error text to the app).
- **Reset password template:** set it to include `{{ .Token }}` (see Accounts → Supabase dashboard).
- **Legal pages:** fill the placeholders in `docs/legal/privacy.html` and `terms.html`, publish them, and get the Thai lawyer / PDPA review (see "Publish legal pages"). Both URLs must open before you submit.
- **Sign in with Apple token revocation is not implemented yet.** App Store Guideline 5.1.1(v) expects an app with Sign in with Apple to revoke the user's Apple token when the account is deleted. `delete-account` does not do this yet. Add it (Apple REST `auth/revoke` with a client secret signed by your Sign in with Apple key) before you submit to App Review, or expect a rejection.
- **Smoke-test the coach live:** run one real `weekly-coach` review and confirm the model accepts the structured-output schema for `changes` (no 400 from the Anthropic API) and that applying the changes works.
- **Store contact details:** fill in the Support URL and the Copyright line in `docs/launch/store-listing.md` (`[SUPPORT URL]`, `[YEAR] [YOUR NAME OR BUSINESS]`), and use a dedicated support email, not a personal one.
- **LICENSE holder:** `LICENSE` still names the Expo template's copyright holder (650 Industries). Replace it with your own name or business, or choose another licence, before the repo goes public.
- **Demo account:** create it in the app, finish setup so it has a generated plan, and put the email and password into App Store Connect review notes (never into the repo).

### 1. Check the project

```bash
npx expo-doctor
npx jest && npx tsc --noEmit && npx expo lint
```

Expected: doctor 18/18, tests and typecheck pass. `expo lint` still shows 5 older errors (the `Notifications` / `AndroidImportance` import in `src/lib/reminders.ts` and others); none are new.

### 2. EAS environment variables

These are the only variables the app reads (`process.env.EXPO_PUBLIC_*`). They are public by design (publishable Supabase key, RevenueCat public SDK keys). Never put `service_role` or a secret key here. `eas.json` sets `environment` per profile, so create each variable for `production`, `preview` and `development`:

```bash
for env in production preview development; do
  npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_URL --value "https://<project-ref>.supabase.co" --environment $env --visibility plaintext
  npx eas-cli@latest env:create --name EXPO_PUBLIC_SUPABASE_KEY --value "sb_publishable_xxx" --environment $env --visibility plaintext
  npx eas-cli@latest env:create --name EXPO_PUBLIC_RC_IOS_KEY --value "appl_xxx" --environment $env --visibility plaintext
  npx eas-cli@latest env:create --name EXPO_PUBLIC_RC_ANDROID_KEY --value "goog_xxx" --environment $env --visibility plaintext
done
npx eas-cli@latest env:list --environment production
```

### 3. Build

`appVersionSource` is `remote` and production auto-increments the build number, so you never edit it by hand. Version is `1.0.0`. The first time, EAS asks to create iOS credentials and an Android keystore: let it.

```bash
npx eas-cli@latest build --profile production --platform all
```

Expected: both builds finish. For a device build with the dev client (Apple sign-in and purchases need a real device), use `--profile development`; `expo-dev-client` is installed for it.

### 4. Submit to testing

```bash
npx eas-cli@latest submit --platform ios --profile production      # TestFlight
npx eas-cli@latest submit --platform android --profile production  # Play internal track
```

Android submit needs a Google service account key configured first (EAS prompts) and the app created in Play Console with the first AAB uploaded once by hand. Then invite 20 to 50 beta testers (TestFlight external group, Play internal testers list).

### 5. Release checklist (on a TestFlight build, then repeat key items on Android)

- [ ] sign up, finish setup, plan-ready, Today shows the slots
- [ ] complete a task, goal progress moves
- [ ] coach review, apply changes
- [ ] 5th free review in a month is blocked
- [ ] sandbox purchase, coach becomes unlimited
- [ ] Restore purchases brings Plus back
- [ ] delete account (data gone, you are signed out)
- [ ] Privacy and Terms links open (consent step, paywall, Settings)
- [ ] Thai and English
- [ ] light and dark mode

### 6. Store listing

Paste from `docs/launch/store-listing.md`. Fill App Privacy / Data safety from `docs/legal/store-privacy.md`. Add the subscriptions to the version for review.

## Landing page

The page is `docs/index.html` (Thai first, with an EN switch). GitHub Pages serves it from `docs/` (Settings → Pages → Deploy from a branch → `master`, folder `/docs`). The privacy and terms pages live next to it in `docs/legal/`. See "Publish legal pages" above: free Pages needs a public repo, and everything under `docs/` (including specs and plans) becomes public; enabling Pages for `docs/` (here or in the legal step) publishes everything under it.

1. **Legal placeholders first**: before turning on Pages or sharing the URL, fill the placeholders in the legal pages (`[CONTACT EMAIL]`, `[REGION]`, the lawyer notes, and the Draft banners), because the landing page links to them.
2. **Footer**: replace `© [YEAR] [YOUR NAME OR BUSINESS]` at the bottom of `docs/index.html`.
3. **Waitlist form**: create a Tally or Google Forms form (collect the email only). Copy its public link.
4. **Set `WAITLIST_URL`**: in the inline script near the bottom of `docs/index.html`, replace `'#waitlist-form-url'` with the form link. Until then, "Join the waitlist" opens the FAQ line "The waitlist opens soon" instead of a dead link.
5. **At launch**: set `APP_STORE_URL` and `PLAY_URL` in the same place (one at a time is fine). As soon as one is set, the page swaps the waitlist buttons for the store buttons, and the pill says "Available now". Leave a store URL empty until that listing is live.
6. **Check after each change**: open the page on a phone in light and dark mode, tap the language switch (TH and EN), and tap the main button. Run `npx jest landing-page` before pushing.
