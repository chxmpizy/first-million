# First Million

A planning and habit app for working toward a first million baht. You describe your day (wake and bed time, work or study blocks, skills, habits to change, a money goal and a goal date). The app builds a personal plan: periods, goals for each period, and tasks placed in 30-minute slots that fit your free time. A weekly AI coach reviews your progress and suggests plan changes you can accept or ignore.

It is a planning tool. It gives no financial advice and promises no income.

Stack: Expo SDK 58, Expo Router, TypeScript, TanStack Query, Supabase (Auth, Postgres with RLS, Edge Functions on Deno), Anthropic API (plan generation and coach, server side only), RevenueCat (Plus subscriptions), `expo-notifications`.

- Free: one AI-built plan, 4 coach reviews per calendar month (Asia/Bangkok).
- Plus: 99 baht per month or 790 baht per year (7-day trial on yearly); re-tune the plan anytime and unlimited coach reviews with a silent fair-use cap.
- Thai and English, light and dark mode, account deletion in Settings.

## Layout

```
src/app/                 screens (Expo Router): Today, Plan, Money, Settings, onboarding, paywall, coach
src/components/          UI by area
src/lib/                 Supabase client, queries, purchases, reminders, i18n
supabase/migrations/     SQL: tables, RLS, save_plan() RPC
supabase/functions/      generate-plan, weekly-coach, revenuecat-webhook, delete-account
supabase/functions/_shared/   pure TypeScript (slots, playbooks, plan validation, limits) used by the app and the functions, tested with Jest
docs/legal/              Privacy Policy and Terms (static HTML)
docs/launch/             store listing and founder checklists
```

## Setup

Requirements: Node 20+, npm, an Expo account, a Supabase project, and (for AI and subscriptions) an Anthropic API key and a RevenueCat project. The Supabase CLI is used through `npx supabase`; Deno is needed for `deno check`.

### 1. Clone and install

```bash
git clone <this repo>
cd first-million
npm install
```

### 2. Supabase

1. Create a project at supabase.com.
2. In the SQL Editor run the files in `supabase/migrations/` in order: `0001_init.sql` to `0005_public.sql` (each is safe to run again).
3. Authentication > Sign In / Providers: allow new users to sign up, enable Email (confirm email is recommended), and enable Apple with your bundle id as a Client ID (native iOS sign-in needs no OAuth secret).
4. Project Settings > API: copy the project URL and the publishable (or anon) key.

### 3. Environment

```bash
cp .env.example .env
```

Fill in the values. The app reads only these, and all of them are public by design (never put a service role or secret key in them):

```
EXPO_PUBLIC_SUPABASE_URL=https://<project-ref>.supabase.co
EXPO_PUBLIC_SUPABASE_KEY=sb_publishable_xxx
EXPO_PUBLIC_RC_IOS_KEY=appl_xxx        # RevenueCat public SDK key, optional
EXPO_PUBLIC_RC_ANDROID_KEY=goog_xxx    # RevenueCat public SDK key, optional
```

Without the RevenueCat keys the app still runs; the Plus screen says subscriptions are not available.

### 4. Edge Functions and secrets

```bash
npx supabase login
npx supabase link --project-ref <project-ref>

npx supabase secrets set ANTHROPIC_API_KEY=<key>
npx supabase secrets set REVENUECAT_WEBHOOK_SECRET=<long random string>
npx supabase secrets set REVENUECAT_SECRET_KEY=<RevenueCat secret API key>

npx supabase functions deploy generate-plan
npx supabase functions deploy weekly-coach
npx supabase functions deploy revenuecat-webhook --no-verify-jwt
npx supabase functions deploy delete-account
```

`revenuecat-webhook` uses `--no-verify-jwt` because RevenueCat does not send a Supabase JWT; the function checks its shared secret instead. Models: `claude-sonnet-5-5` for plan generation, `claude-haiku-5-5` for the coach. All AI calls and all limit checks happen in these functions; the app never holds an AI or payment secret.

### 5. RevenueCat

Create products `plus_monthly` and `plus_yearly` in App Store Connect and Play Console, attach both to an entitlement named `plus`, and make an offering with Monthly and Annual packages current. Point the RevenueCat webhook at `https://<project-ref>.supabase.co/functions/v1/revenuecat-webhook` with the Authorization header set to `Bearer <your webhook secret>`. Details are in `docs/launch/manual-steps.md`.

### 6. Run

```bash
npx expo start
```

Expo Go works for most screens. Purchases and Sign in with Apple need a development build (`expo-dev-client` is installed):

```bash
npx eas-cli@latest build --profile development --platform ios
```

## Commands

| Command | Purpose |
|---|---|
| `npx expo start` | dev server |
| `npx jest` | unit tests (app and `_shared`) |
| `npx tsc --noEmit` | typecheck |
| `npx expo lint` | lint |
| `npx expo-doctor` | project health |
| `npx expo install <pkg>` | install SDK-compatible packages (use this instead of `npm install <pkg>`) |

## Releasing

EAS profiles are in `eas.json` (`development`, `preview`, `production`); each reads its own EAS environment variables. Build numbers are managed remotely. The ordered steps (environment variables, builds, TestFlight and Play internal submission, release checklist) are in `docs/launch/manual-steps.md` under "Release". Store copy is in `docs/launch/store-listing.md`.

## License

MIT. See `LICENSE`.
