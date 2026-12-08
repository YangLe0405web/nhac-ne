-- ============================================================================
-- NHẮC NÈ – MIGRATION 006: NHÓM ĐI CHƠI, VỊ TRÍ & ĐỊA ĐIỂM GỢI Ý
-- Chạy trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Thêm loại nhóm ('general' | 'trip') và vị trí điểm đến cho shared_lists
alter table public.shared_lists
  add column if not exists list_type text not null default 'general'
    check (list_type in ('general', 'trip')),
  add column if not exists location text not null default '';

-- 2. Mở rộng phân loại mục trong shared_list_items thêm 'place' (Địa điểm đi chơi)
alter table public.shared_list_items
  drop constraint if exists shared_list_items_section_check;

alter table public.shared_list_items
  add constraint shared_list_items_section_check
  check (section in ('task', 'packing', 'place'));
