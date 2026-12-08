-- ============================================================================
-- NHẮC NÈ – MIGRATION GIAI ĐOẠN 2: AUTH, PROFILES, CATEGORIES, TASKS, RLS, REALTIME
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. BẢNG PROFILES (gắn 1-1 với auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text,
  timezone text not null default 'Asia/Ho_Chi_Minh',
  created_at timestamptz not null default now()
);

-- 2. BẢNG CATEGORIES (nhóm màu của từng người dùng)
create table if not exists public.categories (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  name text not null check (char_length(trim(name)) > 0),
  color text not null default '#8A8798',
  created_at timestamptz not null default now()
);

create index if not exists idx_categories_user_id on public.categories(user_id);

-- 3. BẢNG TASKS (công việc cá nhân)
create table if not exists public.tasks (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  note text not null default '',
  date date not null,
  time time,
  remind_offset_min integer check (remind_offset_min is null or remind_offset_min >= 0),
  remind_at timestamptz,
  repeat text not null default 'none' check (repeat in ('none', 'daily', 'weekdays', 'weekly')),
  category_id uuid references public.categories(id) on delete set null,
  done boolean not null default false,
  done_at timestamptz,
  reminded boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_tasks_user_date on public.tasks(user_id, date);
-- Index tối ưu cho pg_cron quét nhắc nhở ở Giai đoạn 3
create index if not exists idx_tasks_pending_reminders
  on public.tasks(remind_at)
  where done = false and reminded = false and remind_at is not null;

-- 4. TRIGGER TỰ TẠO PROFILE + 4 NHÓM MÀU MẶC ĐỊNH KHI USER ĐĂNG KÝ MỚI
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'Bạn'), '@', 1)
  );

  insert into public.profiles (id, display_name, timezone)
  values (new.id, v_name, 'Asia/Ho_Chi_Minh')
  on conflict (id) do nothing;

  insert into public.categories (user_id, name, color)
  values
    (new.id, 'Học', '#2F6FED'),
    (new.id, 'Làm', '#E8772E'),
    (new.id, 'Cá nhân', '#2E9E6A'),
    (new.id, 'Khác', '#8A8798');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- 5. TRIGGER TỰ TÍNH remind_at (UTC) TỪ date + time - remind_offset_min THEO TIMEZONE USER
-- Đồng thời reset reminded = false nếu người dùng đổi ngày/giờ/nhắc trước.
create or replace function public.compute_task_remind_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_local_ts timestamp;
  v_utc_ts timestamptz;
begin
  if new.time is null or new.remind_offset_min is null then
    new.remind_at := null;
  else
    select coalesce(timezone, 'Asia/Ho_Chi_Minh')
      into v_tz
      from public.profiles
      where id = new.user_id;

    if v_tz is null then
      v_tz := 'Asia/Ho_Chi_Minh';
    end if;

    v_local_ts := (new.date + new.time) - make_interval(mins => new.remind_offset_min);
    v_utc_ts := v_local_ts at time zone v_tz;
    new.remind_at := v_utc_ts;
  end if;

  if tg_op = 'UPDATE' then
    if (old.date is distinct from new.date)
       or (old.time is distinct from new.time)
       or (old.remind_offset_min is distinct from new.remind_offset_min) then
      new.reminded := false;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_compute_task_remind_at on public.tasks;
create trigger trg_compute_task_remind_at
  before insert or update on public.tasks
  for each row execute function public.compute_task_remind_at();

-- 6. CẤP QUYỀN BẢNG CHO ROLE authenticated + BẬT ROW LEVEL SECURITY (RLS)
-- RLS đảm bảo mỗi người chỉ đọc/ghi dữ liệu của chính mình.
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.profiles to authenticated, service_role;
grant select, insert, update, delete on public.categories to authenticated, service_role;
grant select, insert, update, delete on public.tasks to authenticated, service_role;

alter table public.profiles enable row level security;
alter table public.categories enable row level security;
alter table public.tasks enable row level security;

-- Policies cho profiles
drop policy if exists "profiles_select_own" on public.profiles;
create policy "profiles_select_own" on public.profiles
  for select using (auth.uid() = id);

drop policy if exists "profiles_insert_own" on public.profiles;
create policy "profiles_insert_own" on public.profiles
  for insert with check (auth.uid() = id);

drop policy if exists "profiles_update_own" on public.profiles;
create policy "profiles_update_own" on public.profiles
  for update using (auth.uid() = id) with check (auth.uid() = id);

-- Policies cho categories
drop policy if exists "categories_select_own" on public.categories;
create policy "categories_select_own" on public.categories
  for select using (auth.uid() = user_id);

drop policy if exists "categories_insert_own" on public.categories;
create policy "categories_insert_own" on public.categories
  for insert with check (auth.uid() = user_id);

drop policy if exists "categories_update_own" on public.categories;
create policy "categories_update_own" on public.categories
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "categories_delete_own" on public.categories;
create policy "categories_delete_own" on public.categories
  for delete using (auth.uid() = user_id);

-- Policies cho tasks
drop policy if exists "tasks_select_own" on public.tasks;
create policy "tasks_select_own" on public.tasks
  for select using (auth.uid() = user_id);

drop policy if exists "tasks_insert_own" on public.tasks;
create policy "tasks_insert_own" on public.tasks
  for insert with check (auth.uid() = user_id);

drop policy if exists "tasks_update_own" on public.tasks;
create policy "tasks_update_own" on public.tasks
  for update using (auth.uid() = user_id) with check (auth.uid() = user_id);

drop policy if exists "tasks_delete_own" on public.tasks;
create policy "tasks_delete_own" on public.tasks
  for delete using (auth.uid() = user_id);

-- 7. BẬT SUPABASE REALTIME CHO TASKS & CATEGORIES
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'tasks'
  ) then
    alter publication supabase_realtime add table public.tasks;
  end if;

  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'categories'
  ) then
    alter publication supabase_realtime add table public.categories;
  end if;
end
$$;
