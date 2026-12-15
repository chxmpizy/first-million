-- First Million: plan generation limits
-- Run after 0005_public.sql. Safe to run more than once.
-- The plan-generation gate used settings.plan_generated_at, which the user can clear through the
-- "own settings" RLS policy. Generations are now counted in plan_generations, written only by
-- save_plan() (service role), and save_plan() re-checks the limit inside its transaction.

-- ---------------------------------------------------------------- plan_generations
create table if not exists public.plan_generations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  source text not null
);
create index if not exists plan_generations_user_created on public.plan_generations (user_id, created_at);

alter table public.plan_generations enable row level security;
drop policy if exists "read own plan generations" on public.plan_generations;
create policy "read own plan generations" on public.plan_generations for select to authenticated
  using (user_id = (select auth.uid()));
-- no insert / update / delete policy on purpose: only save_plan() (service role) writes here

-- Existing users who already have a plan count as one generation, so Free users stay at their one plan.
insert into public.plan_generations (user_id, created_at, source)
select s.user_id, s.plan_generated_at, 'backfill'
  from public.settings s
 where s.plan_generated_at is not null
   and not exists (select 1 from public.plan_generations g where g.user_id = s.user_id);

-- ---------------------------------------------------------------- save_plan
-- Same as 0005 plus p_plus (the caller's Plus status) and the limit check + plan_generations row.
drop function if exists public.save_plan(uuid, date, jsonb);

create or replace function public.save_plan(p_user uuid, p_from date, p_plan jsonb, p_plus boolean)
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
  v_count int;
begin
  if v_source not in ('ai', 'playbook') then
    raise exception 'save_plan: invalid source %', v_source;
  end if;
  if p_user is null or p_from is null or jsonb_typeof(p_plan->'periods') is distinct from 'array' then
    raise exception 'save_plan: bad arguments';
  end if;

  -- 0. plan limit, re-checked under a per-user lock so parallel calls can't both pass.
  --    Free: one plan ever. Plus: PLUS_PLAN_DAILY (3, _shared/limits.ts) per Bangkok day.
  perform pg_advisory_xact_lock(hashtext(p_user::text));
  if coalesce(p_plus, false) then
    select count(*) into v_count from public.plan_generations
     where user_id = p_user
       and created_at >= (date_trunc('day', now() at time zone 'Asia/Bangkok') at time zone 'Asia/Bangkok');
    if v_count >= 3 then
      raise exception 'plan_limit_reached: plan_daily';
    end if;
  else
    select count(*) into v_count from public.plan_generations where user_id = p_user;
    if v_count > 0 then
      raise exception 'plan_limit_reached: plus_required';
    end if;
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

  -- 4. count this generation (the limit source of truth)
  insert into public.plan_generations (user_id, source) values (p_user, v_source);

  -- 5. stamp the profile (a display mirror only: the user can edit settings,
  --    create the row if the user has none yet
  insert into public.settings (user_id, plan_generated_at) values (p_user, now())
  on conflict (user_id) do update set plan_generated_at = now(), updated_at = now();
end;
$$;

revoke all on function public.save_plan(uuid, date, jsonb, boolean) from public, anon, authenticated;
grant execute on function public.save_plan(uuid, date, jsonb, boolean) to service_role;

notify pgrst, 'reload schema';
