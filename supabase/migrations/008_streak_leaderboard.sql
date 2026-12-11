-- ============================================================================
-- NHẮC NÈ – MIGRATION 008: BẢNG XẾP HẠNG CHUỖI LỬA CÔNG KHAI (LEADERBOARD)
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Thêm các cột thống kê chuỗi lửa vào bảng profiles
alter table public.profiles
  add column if not exists current_streak integer not null default 0 check (current_streak >= 0),
  add column if not exists best_streak integer not null default 0 check (best_streak >= 0),
  add column if not exists week_streak integer not null default 0 check (week_streak >= 0),
  add column if not exists month_streak integer not null default 0 check (month_streak >= 0),
  add column if not exists streak_updated_at timestamptz not null default now();

create index if not exists idx_profiles_current_streak
  on public.profiles(current_streak desc, best_streak desc);

-- 2. RPC công khai lấy Bảng xếp hạng (SECURITY DEFINER: chỉ trả tên hiển thị & số chuỗi,
--    KHÔNG lộ email hay công việc riêng tư của bất kỳ ai)
create or replace function public.get_streak_leaderboard(p_scope text default 'all')
returns table (
  user_id uuid,
  display_name text,
  score integer,
  current_streak integer,
  best_streak integer,
  rank bigint
)
language sql
security definer
set search_path = public
stable
as $$
  with ranked as (
    select
      p.id as user_id,
      coalesce(nullif(trim(p.display_name), ''), 'Người dùng Nhắc Nè') as display_name,
      case
        when p_scope = 'week' then p.week_streak
        when p_scope = 'month' then p.month_streak
        else greatest(p.current_streak, p.best_streak)
      end as score,
      p.current_streak,
      p.best_streak,
      p.created_at
    from public.profiles p
  )
  select
    r.user_id,
    r.display_name,
    r.score,
    r.current_streak,
    r.best_streak,
    row_number() over (
      order by r.score desc, r.current_streak desc, r.best_streak desc, r.created_at asc
    ) as rank
  from ranked r
  order by rank asc
  limit 100;
$$;

grant execute on function public.get_streak_leaderboard(text) to anon, authenticated;
