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
