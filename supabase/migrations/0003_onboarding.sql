-- First Million: onboarding answers
-- Safe to run more than once. Run after 0002_tasks.sql.

alter table public.settings add column if not exists onboarded boolean not null default false;
-- finish line = birthday + target age (deadline is still stored, so a custom date also works)
alter table public.settings add column if not exists birthday date;
alter table public.settings add column if not exists target_age smallint not null default 24;
alter table public.settings add column if not exists why_reasons text[] not null default '{}';
alter table public.settings add column if not exists why_note text not null default '';
alter table public.settings add column if not exists committed_at timestamptz;

do $$ begin
  alter table public.settings add constraint settings_target_age check (target_age between 16 and 80);
exception when duplicate_object then null; end $$;
do $$ begin
  alter table public.settings add constraint settings_why_note check (char_length(why_note) <= 300);
exception when duplicate_object then null; end $$;

-- people who already use the app keep their list; they see the setup once with packs switched off
notify pgrst, 'reload schema';
