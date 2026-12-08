-- ============================================================================
-- NHẮC NÈ – MIGRATION GIAI ĐOẠN 5: LẶP ÂM LỊCH, DANH SÁCH CHUNG, NHẮC KẾ HOẠCH TUẦN
-- Chạy trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Mở rộng constraint cột repeat của tasks để hỗ trợ lặp theo Âm lịch
alter table public.tasks drop constraint if exists tasks_repeat_check;
alter table public.tasks
  add constraint tasks_repeat_check
  check (repeat in ('none', 'daily', 'weekdays', 'weekly', 'lunar_monthly', 'lunar_yearly'));

-- 2. Thêm tuỳ chọn nhắc lên kế hoạch tuần (Chủ nhật 20:00) vào profiles
alter table public.profiles
  add column if not exists weekly_plan_reminder boolean not null default true;

-- 3. Bảng DANH SÁCH CHUNG (vd: "Đi Đà Lạt", "Đồ án nhóm")
create table if not exists public.shared_lists (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(trim(name)) > 0),
  owner_id uuid not null references auth.users(id) on delete cascade,
  invite_code text not null unique default substr(replace(gen_random_uuid()::text, '-', ''), 1, 10),
  created_at timestamptz not null default now()
);

create table if not exists public.shared_list_members (
  list_id uuid not null references public.shared_lists(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  display_name text not null default 'Thành viên',
  joined_at timestamptz not null default now(),
  primary key (list_id, user_id)
);

create table if not exists public.shared_list_items (
  id uuid primary key default gen_random_uuid(),
  list_id uuid not null references public.shared_lists(id) on delete cascade,
  title text not null check (char_length(trim(title)) > 0),
  done boolean not null default false,
  done_by_name text,
  created_by uuid references auth.users(id) on delete set null,
  created_at timestamptz not null default now()
);

create index if not exists idx_shared_members_user on public.shared_list_members(user_id);
create index if not exists idx_shared_items_list on public.shared_list_items(list_id);

-- Cấp quyền bảng cho role authenticated
grant usage on schema public to authenticated, service_role;
grant select, insert, update, delete on public.shared_lists to authenticated, service_role;
grant select, insert, update, delete on public.shared_list_members to authenticated, service_role;
grant select, insert, update, delete on public.shared_list_items to authenticated, service_role;

-- Hàm helper kiểm tra thành viên (SECURITY DEFINER để tránh đệ quy RLS)
create or replace function public.is_shared_list_member(p_list_id uuid)
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.shared_list_members
    where list_id = p_list_id and user_id = auth.uid()
  );
$$;

-- Trigger tự thêm người tạo danh sách vào bảng thành viên
create or replace function public.handle_new_shared_list()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
begin
  select coalesce(display_name, 'Chủ nhóm')
    into v_name
    from public.profiles
    where id = new.owner_id;

  insert into public.shared_list_members (list_id, user_id, display_name)
  values (new.id, new.owner_id, coalesce(v_name, 'Chủ nhóm'))
  on conflict (list_id, user_id) do nothing;

  return new;
end;
$$;

drop trigger if exists trg_new_shared_list on public.shared_lists;
create trigger trg_new_shared_list
  after insert on public.shared_lists
  for each row execute function public.handle_new_shared_list();

-- Hàm RPC tham gia danh sách bằng mã mời (không làm lộ danh sách của người khác)
create or replace function public.join_shared_list(p_invite_code text)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  v_list_id uuid;
  v_name text;
begin
  if auth.uid() is null then
    raise exception 'Chưa đăng nhập';
  end if;

  select id into v_list_id
    from public.shared_lists
    where invite_code = trim(p_invite_code)
    limit 1;

  if v_list_id is null then
    raise exception 'Mã mời không tồn tại hoặc đã hết hạn';
  end if;

  select coalesce(display_name, 'Thành viên')
    into v_name
    from public.profiles
    where id = auth.uid();

  insert into public.shared_list_members (list_id, user_id, display_name)
  values (v_list_id, auth.uid(), coalesce(v_name, 'Thành viên'))
  on conflict (list_id, user_id) do nothing;

  return v_list_id;
end;
$$;

grant execute on function public.join_shared_list(text) to authenticated;

-- 4. Bật RLS cho các bảng Danh sách chung
alter table public.shared_lists enable row level security;
alter table public.shared_list_members enable row level security;
alter table public.shared_list_items enable row level security;

-- shared_lists: chỉ thành viên hoặc chủ sở hữu mới xem; chủ sở hữu mới sửa/xoá
drop policy if exists "shared_lists_select_member" on public.shared_lists;
create policy "shared_lists_select_member" on public.shared_lists
  for select using (owner_id = auth.uid() or public.is_shared_list_member(id));

drop policy if exists "shared_lists_insert_owner" on public.shared_lists;
create policy "shared_lists_insert_owner" on public.shared_lists
  for insert with check (owner_id = auth.uid());

drop policy if exists "shared_lists_update_owner" on public.shared_lists;
create policy "shared_lists_update_owner" on public.shared_lists
  for update using (owner_id = auth.uid()) with check (owner_id = auth.uid());

drop policy if exists "shared_lists_delete_owner" on public.shared_lists;
create policy "shared_lists_delete_owner" on public.shared_lists
  for delete using (owner_id = auth.uid());

-- shared_list_members: thành viên cùng nhóm được xem nhau; tự rời nhóm (delete own)
drop policy if exists "shared_members_select" on public.shared_list_members;
create policy "shared_members_select" on public.shared_list_members
  for select using (public.is_shared_list_member(list_id));

drop policy if exists "shared_members_delete_self" on public.shared_list_members;
create policy "shared_members_delete_self" on public.shared_list_members
  for delete using (user_id = auth.uid());

-- shared_list_items: mọi thành viên trong nhóm đều được xem/thêm/sửa/xoá việc
drop policy if exists "shared_items_select_member" on public.shared_list_items;
create policy "shared_items_select_member" on public.shared_list_items
  for select using (public.is_shared_list_member(list_id));

drop policy if exists "shared_items_insert_member" on public.shared_list_items;
create policy "shared_items_insert_member" on public.shared_list_items
  for insert with check (public.is_shared_list_member(list_id));

drop policy if exists "shared_items_update_member" on public.shared_list_items;
create policy "shared_items_update_member" on public.shared_list_items
  for update using (public.is_shared_list_member(list_id))
  with check (public.is_shared_list_member(list_id));

drop policy if exists "shared_items_delete_member" on public.shared_list_items;
create policy "shared_items_delete_member" on public.shared_list_items
  for delete using (public.is_shared_list_member(list_id));

-- 5. Bật Realtime cho shared_list_items
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shared_list_items'
  ) then
    alter publication supabase_realtime add table public.shared_list_items;
  end if;
end
$$;
