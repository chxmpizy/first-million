-- First Million: public version
-- Safe to run more than once. Run after 0004_coach.sql.
-- Adds profile columns on settings, periods + period_goals, plan links on tasks,
-- entitlements (written only by the service role) and the save_plan() RPC.

-- ---------------------------------------------------------------- settings
alter table public.settings add column if not exists display_name text not null default '';
alter table public.settings add column if not exists role text;
alter table public.settings add column if not exists age_range text;
alter table public.settings add column if not exists wake_time text not null default '07:00';
alter table public.settings add column if not exists bed_time text not null default '23:00';
alter table public.settings add column if not exists work_blocks jsonb not null default '[]'::jsonb;
alter table public.settings add column if not exists skills text[] not null default '{}';
alter table public.settings add column if not exists bad_habits text[] not null default '{}';
alter table public.settings add column if not exists monthly_income numeric;
alter table public.settings add column if not exists money_goal numeric not null default 1000000;
alter table public.settings add column if not exists goal_date date;
alter table public.settings add column if not exists playbook_id text;
alter table public.settings add column if not exists playbook_version int;
alter table public.settings add column if not exists consent_version text;
alter table public.settings add column if not exists consented_at timestamptz;
alter table public.settings add column if not exists plan_generated_at timestamptz;
alter table public.settings add column if not exists review_day smallint not null default 0;

do $$ begin
  alter table public.settings add constraint settings_wake_time
    check (wake_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.settings add constraint settings_bed_time
    check (bed_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$');
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.settings add constraint settings_review_day
    check (review_day between 0 and 6);
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- periods
create table if not exists public.periods (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  seq int not null,
  title text not null,
  start_date date not null,
  end_date date not null check (end_date >= start_date),
  money_target numeric,
  created_at timestamptz not null default now()
);
create index if not exists periods_user_start on public.periods (user_id, start_date);

create table if not exists public.period_goals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  period_id uuid not null references public.periods (id) on delete cascade,
  seq int not null,
  title text not null,
  target int not null default 1 check (target >= 1),
  adjust int not null default 0,
  source text not null default 'user' check (source in ('ai', 'playbook', 'user'))
);
create index if not exists period_goals_period on public.period_goals (period_id);
create index if not exists period_goals_user on public.period_goals (user_id);

alter table public.periods enable row level security;
alter table public.period_goals enable row level security;

drop policy if exists "own periods" on public.periods;
create policy "own periods" on public.periods for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own period goals" on public.period_goals;
create policy "own period goals" on public.period_goals for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- ---------------------------------------------------------------- tasks
alter table public.tasks add column if not exists period_id uuid references public.periods (id) on delete cascade;
alter table public.tasks add column if not exists period_goal_id uuid references public.period_goals (id) on delete set null;
alter table public.tasks add column if not exists source text not null default 'user';
alter table public.tasks add column if not exists remind boolean not null default false;
create index if not exists tasks_period on public.tasks (period_id);

do $$ begin
  alter table public.tasks add constraint tasks_source
    check (source in ('ai', 'playbook', 'user', 'coach'));
exception when duplicate_object then null; end $$;

-- ---------------------------------------------------------------- entitlements
-- Written only by the RevenueCat webhook (service role). The app can only read its own row.
create table if not exists public.entitlements (
  user_id uuid primary key references auth.users (id) on delete cascade,
  plus boolean not null default false,
  product_id text,
  expires_at timestamptz,
  updated_at timestamptz not null default now()
);
alter table public.entitlements enable row level security;
drop policy if exists "read own entitlement" on public.entitlements;
create policy "read own entitlement" on public.entitlements for select to authenticated
  using (user_id = (select auth.uid()));
-- no insert / update / delete policy on purpose: only the service role writes here

-- ---------------------------------------------------------------- save_plan
-- Replaces the user's plan from p_from onwards, in one transaction.
-- p_plan = DraftPlan: { source?: 'ai'|'playbook', periods: [{ seq, title, start, end, moneyTarget,
--   goals: [{ seq, title, target }], tasks: [{ title, note, category, days, start, end, goalSeq, remind }] }] }
create or replace function public.save_plan(p_user uuid, p_from date, p_plan jsonb)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  v_source text := coalesce(p_plan->>'source', 'ai');
  v_period jsonb;
  v_goal jsonb;
  v_task jsonb;
  v_period_id uuid;
  v_goal_id uuid;
  v_goal_ids jsonb;
begin
  if v_source not in ('ai', 'playbook') then
    raise exception 'save_plan: invalid source %', v_source;
  end if;
  if p_user is null or p_from is null or jsonb_typeof(p_plan->'periods') is distinct from 'array' then
    raise exception 'save_plan: bad arguments';
  end if;

  -- 1. a period that already started but runs past p_from is cut short the day before
  update public.periods
     set end_date = p_from - 1
   where user_id = p_user and start_date < p_from and end_date >= p_from;

  -- 2. later periods are replaced (cascade removes their goals and tasks)
  delete from public.periods where user_id = p_user and start_date >= p_from;

  -- 3. insert the new periods with their goals and tasks
  for v_period in select value from jsonb_array_elements(p_plan->'periods') loop
    insert into public.periods (user_id, seq, title, start_date, end_date, money_target)
    values (
      p_user,
      (v_period->>'seq')::int,
      v_period->>'title',
      (v_period->>'start')::date,
      (v_period->>'end')::date,
      nullif(v_period->>'moneyTarget', '')::numeric
    )
    returning id into v_period_id;

    v_goal_ids := '{}'::jsonb;
    for v_goal in select value from jsonb_array_elements(coalesce(v_period->'goals', '[]'::jsonb)) loop
      insert into public.period_goals (user_id, period_id, seq, title, target, source)
      values (
        p_user,
        v_period_id,
        (v_goal->>'seq')::int,
        v_goal->>'title',
        coalesce((v_goal->>'target')::int, 1),
        v_source
      )
      returning id into v_goal_id;
      v_goal_ids := v_goal_ids || jsonb_build_object(v_goal->>'seq', v_goal_id);
    end loop;

    for v_task in select value from jsonb_array_elements(coalesce(v_period->'tasks', '[]'::jsonb)) loop
      insert into public.tasks (
        user_id, title, note, start_time, end_time, category, days,
        period_id, period_goal_id, source, remind
      )
      values (
        p_user,
        v_task->>'title',
        coalesce(v_task->>'note', ''),
        nullif(v_task->>'start', ''),
        nullif(v_task->>'end', ''),
        coalesce(v_task->>'category', 'life'),
        coalesce(
          (select array_agg(d::smallint) from jsonb_array_elements_text(v_task->'days') as d),
          '{}'::smallint[]
        ),
        v_period_id,
        nullif(v_goal_ids->>(v_task->>'goalSeq'), '')::uuid,
        v_source,
        coalesce((v_task->>'remind')::boolean, false)
      );
    end loop;
  end loop;

  -- 4. stamp the profile (create the row if the user has none yet)
  insert into public.settings (user_id, plan_generated_at) values (p_user, now())
  on conflict (user_id) do update set plan_generated_at = now(), updated_at = now();
end;
$$;

revoke all on function public.save_plan(uuid, date, jsonb) from public, anon, authenticated;
grant execute on function public.save_plan(uuid, date, jsonb) to service_role;

notify pgrst, 'reload schema';
