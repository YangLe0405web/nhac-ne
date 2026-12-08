-- ============================================================================
-- NHẮC NÈ – MIGRATION 005: NGÀY SỰ KIỆN CHO NHÓM CHUNG + DANH SÁCH CHUẨN BỊ ĐỒ
-- Chạy trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Thêm ngày sự kiện & ghi chú chung cho bảng shared_lists
alter table public.shared_lists
  add column if not exists event_date date,
  add column if not exists event_note text not null default '';

-- Cho phép thành viên trong nhóm cùng cập nhật ngày/ghi chú sự kiện (chỉ chủ nhóm mới được xoá nhóm)
drop policy if exists "shared_lists_update_owner" on public.shared_lists;
drop policy if exists "shared_lists_update_member" on public.shared_lists;
create policy "shared_lists_update_member" on public.shared_lists
  for update
  using (owner_id = auth.uid() or public.is_shared_list_member(id))
  with check (owner_id = auth.uid() or public.is_shared_list_member(id));

-- 2. Thêm phân loại mục ('task' = Công việc, 'packing' = Chuẩn bị đồ) & ngày hạn chót
alter table public.shared_list_items
  add column if not exists section text not null default 'task'
    check (section in ('task', 'packing')),
  add column if not exists due_date date;

-- Bật Realtime cho shared_lists để đổi ngày/ghi chú nhóm là máy bạn bè cập nhật ngay
do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'shared_lists'
  ) then
    alter publication supabase_realtime add table public.shared_lists;
  end if;
end
$$;
