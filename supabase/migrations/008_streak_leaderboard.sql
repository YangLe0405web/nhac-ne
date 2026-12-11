-- ============================================================================
-- NHẮC NÈ – MIGRATION 008: BẢNG XẾP HẠNG CHUỖI LỬA CÔNG KHAI (TÍNH TRỰC TIẾP TỪ TASKS)
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Thêm các cột thống kê chuỗi lửa vào bảng profiles (dùng để cache/tham khảo)
alter table public.profiles
  add column if not exists current_streak integer not null default 0 check (current_streak >= 0),
  add column if not exists best_streak integer not null default 0 check (best_streak >= 0),
  add column if not exists week_streak integer not null default 0 check (week_streak >= 0),
  add column if not exists month_streak integer not null default 0 check (month_streak >= 0),
  add column if not exists streak_updated_at timestamptz not null default now();

-- 2. RPC công khai lấy Bảng xếp hạng tính TRỰC TIẾP từ bảng tasks của tất cả người dùng
--    (SECURITY DEFINER: chỉ trả tên hiển thị & số chuỗi lửa, KHÔNG lộ email hay nội dung việc)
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
  with vn_now as (
    select (now() at time zone 'Asia/Ho_Chi_Minh')::date as today
  ),
  -- Gom theo từng (user_id, date): 1 ngày được tính "giữ lửa" khi có >= 1 việc và xong hết
  daily_done as (
    select
      t.user_id,
      t.date
    from public.tasks t, vn_now
    where t.date <= vn_now.today
    group by t.user_id, t.date
    having count(*) > 0 and bool_and(t.done)
  ),
  -- Thuật toán Gaps-and-Islands tìm từng đoạn ngày liên tiếp của mỗi user
  islands as (
    select
      d.user_id,
      d.date,
      d.date - (row_number() over (partition by d.user_id order by d.date))::int as grp
    from daily_done d
  ),
  streaks as (
    select
      i.user_id,
      count(*)::int as len,
      max(i.date) as last_day
    from islands i
    group by i.user_id, i.grp
  ),
  user_scores as (
    select
      p.id as user_id,
      coalesce(nullif(trim(p.display_name), ''), 'Người dùng Nhắc Nè') as display_name,
      p.created_at,
      -- Chuỗi hiện tại (kết thúc ở hôm nay hoặc hôm qua)
      coalesce((
        select s.len
        from streaks s, vn_now
        where s.user_id = p.id
          and s.last_day >= vn_now.today - 1
        order by s.last_day desc
        limit 1
      ), 0)::int as calc_current_streak,
      -- Chuỗi dài nhất lịch sử
      coalesce((
        select max(s.len)
        from streaks s
        where s.user_id = p.id
      ), 0)::int as calc_best_streak,
      -- Số ngày giữ lửa trong tuần này (T2 -> hôm nay)
      coalesce((
        select count(*)::int
        from daily_done d, vn_now
        where d.user_id = p.id
          and d.date >= date_trunc('week', vn_now.today::timestamp)::date
          and d.date <= vn_now.today
      ), 0)::int as calc_week_streak,
      -- Số ngày giữ lửa trong tháng này
      coalesce((
        select count(*)::int
        from daily_done d, vn_now
        where d.user_id = p.id
          and date_trunc('month', d.date::timestamp) = date_trunc('month', vn_now.today::timestamp)
      ), 0)::int as calc_month_streak
    from public.profiles p
  ),
  final_scores as (
    select
      u.user_id,
      u.display_name,
      u.created_at,
      u.calc_current_streak as current_streak,
      u.calc_best_streak as best_streak,
      case
        when p_scope = 'week' then u.calc_week_streak
        when p_scope = 'month' then u.calc_month_streak
        else greatest(u.calc_current_streak, u.calc_best_streak)
      end as score
    from user_scores u
  )
  select
    f.user_id,
    f.display_name,
    f.score,
    f.current_streak,
    f.best_streak,
    row_number() over (
      order by f.score desc, f.current_streak desc, f.best_streak desc, f.created_at asc
    ) as rank
  from final_scores f
  order by rank asc
  limit 100;
$$;

grant execute on function public.get_streak_leaderboard(text) to anon, authenticated;
