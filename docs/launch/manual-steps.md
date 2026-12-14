# Manual launch steps (founder)

## Database

- Run `supabase/migrations/0005_public.sql` in the Supabase SQL Editor (safe to run more than once).

## Onboarding check

Run `npx expo start`, open on iOS and go through setup (also try the replay entry from Plan → Settings):

- The new steps appear in order: name + role (after language), schedule (wake, bed, up to 3 work/study blocks), strengths, habits, then consent before the commit step.
- Consent has no Skip, and Continue stays disabled until the checkbox is ticked. The Privacy / Terms links show only once Task 16 sets the URLs.
- Skip the schedule, strengths and habits steps: the plan should use wake 07:00, bed 23:00, no blocks, no skills, no habits. The name may be left empty.
- A goal date of today or earlier keeps Continue disabled on the finish step.
- After finishing, the `settings` row in Supabase has the new columns filled in (display_name, role, age_range, wake_time, bed_time, work_blocks, skills, bad_habits, monthly_income, money_goal, goal_date, consent_version, consented_at). No starter tasks are inserted any more.

## generate-plan Edge Function

Deploy and set the secret (from the repo root):

```bash
npx supabase functions deploy generate-plan
npx supabase secrets set ANTHROPIC_API_KEY=<your key>   # skip if already set for weekly-coach
```

Checks (local: `npx supabase functions serve generate-plan --env-file supabase/.env.local`, URL `http://localhost:54321/functions/v1/generate-plan`; deployed: `https://<project>.supabase.co/functions/v1/generate-plan`). Use a test user who finished onboarding (goal date set):

```bash
curl -X POST <url> -H "Authorization: Bearer <test user JWT>" -H "Content-Type: application/json" \
  -d '{"mode":"first","lang":"en"}'
```

- Returns `200 {"periods": N, "source": "ai"}` and rows appear in `periods`, `period_goals` and `tasks` (and `settings.plan_generated_at`, `playbook_id`, `playbook_version` are set).
- A second call as a Free user returns `403 {"error":"plus_required"}`.
- With `ANTHROPIC_API_KEY` unset (remove it from the env file for a local run), the first call for a fresh user still returns `200` with `"source": "playbook"`.
- A user with no goal date returns `400 {"error":"profile_incomplete"}`; no token returns `401`.

## Plan-ready check

Needs the generate-plan function deployed (see above). Run `npx expo start`, open on iOS with a fresh test account:

- Finish setup. A spinner with "Building your plan" shows (it may take a minute or two), then "Your plan is ready" lists the first period with its dates, its goals, up to 3 timed tasks for today and up to 3 playbook principles. "Start today" opens the tabs.
- Switch the app to Thai before setup: every string on the screen is Thai, including the principles.
- Turn on airplane mode before the last setup step finishes: the screen shows "We couldn't build your plan" with "Try again" and "Use the standard plan". Turn the network back on and tap either: the plan appears.
- As a Free user who already has a plan, replay setup (Plan → Settings): after saving, the tabs open straight away and the current plan is unchanged (no error shown).
- Today tab: a task from a generated period shows only on days inside that period.
