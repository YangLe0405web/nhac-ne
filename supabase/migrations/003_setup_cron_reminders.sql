-- ============================================================================
-- NHẮC NÈ – THIẾT LẬP PG_CRON GỌI EDGE FUNCTION SEND-REMINDERS MỖI PHÚT
--
-- HƯỚNG DẪN TRƯỚC KHI CHẠY:
-- 1. Thay YOUR_PROJECT_REF bằng mã dự án Supabase của bạn (vd: anblaunpnfgiawpiibqm)
-- 2. Thay YOUR_CRON_SECRET bằng chuỗi bí mật bạn đã đặt bằng lệnh:
--    supabase secrets set CRON_SECRET="..."
-- 3. Chạy file này trong Supabase Dashboard -> SQL Editor
-- ============================================================================

create extension if not exists pg_cron with schema extensions;
create extension if not exists pg_net with schema extensions;

-- Xoá lịch cũ nếu đã tồn tại để tránh tạo trùng
select cron.unschedule('nhac-ne-send-reminders')
where exists (
  select 1 from cron.job where jobname = 'nhac-ne-send-reminders'
);

-- Gọi Edge Function mỗi phút (* * * * *)
select cron.schedule(
  'nhac-ne-send-reminders',
  '* * * * *',
  $$
  select
    net.http_post(
      url := 'https://anblaunpnfgiawpiibqm.supabase.co/functions/v1/send-reminders',
      headers := jsonb_build_object(
        'Content-Type', 'application/json',
        'x-cron-secret', 'nhacne_secret_2026'
      ),
      body := '{"mode":"cron"}'::jsonb
    ) as request_id;
  $$
);

-- Kiểm tra job đã được tạo:
-- select * from cron.job;
