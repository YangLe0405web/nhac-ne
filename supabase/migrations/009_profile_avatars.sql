-- ============================================================================
-- NHẮC NÈ – MIGRATION 009: ẢNH ĐẠI DIỆN GMAIL & AVATAR THÚ CƯNG CHO HỒ SƠ + XẾP HẠNG
-- Chạy toàn bộ file này trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

-- 1. Thêm cột avatar_url vào bảng profiles (lưu URL ảnh Google hoặc mã 'pet:cat', 'pet:dog'...)
alter table public.profiles
  add column if not exists avatar_url text;

-- 2. Đồng bộ sẵn ảnh Gmail cho các tài khoản Google đã đăng ký trước đó (nếu chưa đặt avatar)
update public.profiles p
set avatar_url = coalesce(
  u.raw_user_meta_data ->> 'avatar_url',
  u.raw_user_meta_data ->> 'picture'
)
from auth.users u
where p.id = u.id
  and (p.avatar_url is null or trim(p.avatar_url) = '')
  and coalesce(u.raw_user_meta_data ->> 'avatar_url', u.raw_user_meta_data ->> 'picture') is not null;

-- 3. Cập nhật trigger tạo user mới để tự lấy ảnh Gmail ngay lần đăng nhập đầu tiên
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_name text;
  v_avatar text;
begin
  v_name := coalesce(
    new.raw_user_meta_data ->> 'full_name',
    new.raw_user_meta_data ->> 'name',
    split_part(coalesce(new.email, 'Bạn'), '@', 1)
  );
  v_avatar := coalesce(
    new.raw_user_meta_data ->> 'avatar_url',
    new.raw_user_meta_data ->> 'picture'
  );

  insert into public.profiles (id, display_name, timezone, avatar_url)
  values (new.id, v_name, 'Asia/Ho_Chi_Minh', v_avatar)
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

-- 4. Cập nhật RPC get_streak_leaderboard để trả thêm avatar_url (phải drop vì đổi cột trả về)
drop function if exists public.get_streak_leaderboard(text);

create or replace function public.get_streak_leaderboard(p_scope text default 'all')
returns table (
  user_id uuid,
  display_name text,
  avatar_url text,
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
  daily_done as (
    select
      t.user_id,
      t.date
    from public.tasks t, vn_now
    where t.date <= vn_now.today
    group by t.user_id, t.date
    having count(*) > 0 and bool_and(t.done)
  ),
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
      p.avatar_url,
      p.created_at,
      coalesce((
        select s.len
        from streaks s, vn_now
        where s.user_id = p.id
          and s.last_day >= vn_now.today - 1
        order by s.last_day desc
        limit 1
      ), 0)::int as calc_current_streak,
      coalesce((
        select max(s.len)
        from streaks s
        where s.user_id = p.id
      ), 0)::int as calc_best_streak,
      coalesce((
        select count(*)::int
        from daily_done d, vn_now
        where d.user_id = p.id
          and d.date >= date_trunc('week', vn_now.today::timestamp)::date
          and d.date <= vn_now.today
      ), 0)::int as calc_week_streak,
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
      u.avatar_url,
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
    f.avatar_url,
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
