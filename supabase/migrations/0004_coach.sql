-- First Million: AI weekly coach
-- Safe to run more than once. Run after 0003_onboarding.sql.
-- Each row is one weekly review written by the coach (Edge Function "weekly-coach").
-- The app can only read its own rows. Only the Edge Function (service role) can add rows,
-- so nobody can delete rows to get around the weekly limit.

create table if not exists public.coach_reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  lang text not null default 'en' check (lang in ('en', 'th')),
  -- the numbers the review was based on (pace, savings, completion …)
  stats jsonb not null default '{}'::jsonb,
  -- the coach's answer: headline, summary, wins, focus, suggestions[]
  review jsonb not null,
  model text not null default '',
  created_at timestamptz not null default now()
);
create index if not exists coach_reviews_user_created on public.coach_reviews (user_id, created_at desc);

alter table public.coach_reviews enable row level security;
drop policy if exists "read own coach reviews" on public.coach_reviews;
create policy "read own coach reviews" on public.coach_reviews for select to authenticated
  using (user_id = (select auth.uid()));
-- no insert / update / delete policy on purpose: only the service role writes here

notify pgrst, 'reload schema';
