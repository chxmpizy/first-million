-- First Million: ตารางทั้งหมดผูกกับผู้ใช้ที่ล็อกอิน (auth.uid())
-- รันซ้ำได้ ไม่ error
-- Row Level Security เปิดทุกตาราง: แต่ละคนเห็นและแก้ได้แค่ข้อมูลของตัวเอง

-- งานที่ติ๊กใน 12 สัปดาห์ และเป้าย่อยที่ติ๊กเอง
create table if not exists public.checks (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  item_id text not null,
  done boolean not null default false,
  updated_at timestamptz not null default now(),
  primary key (user_id, item_id)
);

-- กิจวัตรรายวัน: มีแถว = ทำแล้ว
create table if not exists public.habit_logs (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  habit_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, day, habit_id)
);

-- สมุดบันทึกเงิน: biz = รายได้ธุรกิจ, job = เงินเดือน/ฝึกงาน, nw = ยอดเงินเก็บรวม ณ วันนั้น
create table if not exists public.money_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  day date not null,
  kind text not null check (kind in ('biz', 'job', 'nw')),
  amount numeric(12, 2) not null check (amount >= 0),
  note text not null default '' check (char_length(note) <= 120),
  created_at timestamptz not null default now()
);
create index if not exists money_entries_user_day on public.money_entries (user_id, day desc);

-- ตั้งค่า (วันเกิดครบ 24 = เส้นชัย)
create table if not exists public.settings (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  deadline date not null default '2029-01-24',
  updated_at timestamptz not null default now()
);

alter table public.checks enable row level security;
alter table public.habit_logs enable row level security;
alter table public.money_entries enable row level security;
alter table public.settings enable row level security;

drop policy if exists "own checks" on public.checks;
create policy "own checks" on public.checks for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own habit logs" on public.habit_logs;
create policy "own habit logs" on public.habit_logs for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own money" on public.money_entries;
create policy "own money" on public.money_entries for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "own settings" on public.settings;
create policy "own settings" on public.settings for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
