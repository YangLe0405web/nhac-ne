-- ============================================================================
-- NHẮC NÈ – MIGRATION 007: CÀI ĐẶT GIỜ & THÔNG BÁO NHẮC CHO NHÓM CHUNG
-- Chạy trong Supabase Dashboard -> SQL Editor -> New Query -> Run
-- ============================================================================

alter table public.shared_lists
  add column if not exists event_time time,
  add column if not exists remind_offset_min integer check (remind_offset_min is null or remind_offset_min >= 0),
  add column if not exists remind_at timestamptz,
  add column if not exists reminded boolean not null default false;

create index if not exists idx_shared_lists_pending_reminders
  on public.shared_lists(remind_at)
  where reminded = false and remind_at is not null;

-- Trigger tự tính remind_at (UTC) từ event_date + event_time - remind_offset_min
-- và tự reset reminded = false khi ngày/giờ/nhắc trước thay đổi
create or replace function public.compute_shared_list_remind_at()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_tz text;
  v_local_ts timestamp;
begin
  if new.event_date is null or new.event_time is null or new.remind_offset_min is null then
    new.remind_at := null;
  else
    select coalesce(timezone, 'Asia/Ho_Chi_Minh')
      into v_tz
      from public.profiles
      where id = new.owner_id;

    if v_tz is null then
      v_tz := 'Asia/Ho_Chi_Minh';
    end if;

    v_local_ts := (new.event_date + new.event_time) - make_interval(mins => new.remind_offset_min);
    new.remind_at := v_local_ts at time zone v_tz;
  end if;

  if tg_op = 'UPDATE' then
    if (old.event_date is distinct from new.event_date)
       or (old.event_time is distinct from new.event_time)
       or (old.remind_offset_min is distinct from new.remind_offset_min) then
      new.reminded := false;
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_compute_shared_list_remind_at on public.shared_lists;
create trigger trg_compute_shared_list_remind_at
  before insert or update on public.shared_lists
  for each row execute function public.compute_shared_list_remind_at();
