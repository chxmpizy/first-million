-- First Million: editable daily to-do list
-- Safe to run more than once. Run after 0001_init.sql.
-- Completions are stored in habit_logs (habit_id = task id).

create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(title) between 1 and 200),
  note text not null default '' check (char_length(note) <= 2000),
  start_time text check (start_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  end_time text check (end_time ~ '^([01][0-9]|2[0-3]):[0-5][0-9]$'),
  category text not null default 'life'
    check (category in ('deep', 'client', 'work', 'study', 'health', 'life')),
  -- repeat on these weekdays (0 = Sunday … 6 = Saturday)
  days smallint[] not null default '{}' check (days <@ '{0,1,2,3,4,5,6}'::smallint[]),
  -- one-off task on a single date (when set, days is ignored)
  day date,
  created_at timestamptz not null default now(),
  check (end_time is null or (start_time is not null and end_time > start_time)),
  check (day is not null or cardinality(days) > 0)
);
create index if not exists tasks_user on public.tasks (user_id);

-- set once the starter list has been copied in, so deleting everything does not bring it back
alter table public.settings add column if not exists tasks_seeded boolean not null default false;

alter table public.tasks enable row level security;
drop policy if exists "own tasks" on public.tasks;
create policy "own tasks" on public.tasks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
