// Supabase Edge Function: send-reminders
// Chạy trên Deno runtime của Supabase (gói miễn phí).
// Hỗ trợ 2 chế độ:
//   1. { mode: "cron" } (mặc định): gọi bởi pg_cron mỗi phút, xác thực bằng header x-cron-secret.
//   2. { mode: "test" }: gọi từ nút "Gửi thông báo thử" trên app, xác thực bằng JWT người dùng.

import { createClient } from 'npm:@supabase/supabase-js@2';
import webpush from 'npm:web-push@3.6.7';

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers':
    'authorization, x-client-info, apikey, content-type, x-cron-secret',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
};

interface PushSubscriptionRow {
  id: string;
  user_id: string;
  endpoint: string;
  p256dh: string;
  auth: string;
}

interface DueTaskRow {
  id: string;
  user_id: string;
  title: string;
  date: string;
  time: string | null;
}

function jsonResponse(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, 'Content-Type': 'application/json' },
  });
}

function timingSafeEqual(a: string, b: string): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  }
  return diff === 0;
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') {
    return new Response('ok', { headers: corsHeaders });
  }

  if (req.method !== 'POST') {
    return jsonResponse({ error: 'Method not allowed' }, 405);
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')?.trim();
    const serviceRoleKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')?.trim();
    const vapidPublicKey = Deno.env.get('VAPID_PUBLIC_KEY')?.trim();
    const vapidPrivateKey = Deno.env.get('VAPID_PRIVATE_KEY')?.trim();
    const rawSubject =
      Deno.env.get('VAPID_SUBJECT')?.trim() || 'mailto:nhacne@example.com';
    const vapidSubject =
      rawSubject.startsWith('mailto:') || rawSubject.startsWith('https://')
        ? rawSubject
        : `mailto:${rawSubject}`;

    if (!supabaseUrl || !serviceRoleKey || !vapidPublicKey || !vapidPrivateKey) {
      return jsonResponse(
        { error: 'Thiếu biến môi trường VAPID hoặc Supabase secrets.' },
        500
      );
    }

    webpush.setVapidDetails(vapidSubject, vapidPublicKey, vapidPrivateKey);

  const supabaseAdmin = createClient(supabaseUrl, serviceRoleKey, {
    auth: { persistSession: false },
  });

  let body: { mode?: string } = {};
  try {
    body = await req.json();
  } catch {
    body = {};
  }

  const mode = body.mode ?? 'cron';

  async function sendToSubscriptions(
    subs: PushSubscriptionRow[],
    payload: Record<string, unknown>
  ): Promise<{ sent: number; removed: number }> {
    let sent = 0;
    let removed = 0;
    const payloadStr = JSON.stringify(payload);

    await Promise.all(
      subs.map(async (sub) => {
        try {
          await webpush.sendNotification(
            {
              endpoint: sub.endpoint,
              keys: {
                p256dh: sub.p256dh,
                auth: sub.auth,
              },
            },
            payloadStr
          );
          sent += 1;
        } catch (err: unknown) {
          const statusCode =
            typeof err === 'object' && err !== null && 'statusCode' in err
              ? Number((err as { statusCode?: number }).statusCode)
              : 0;
          // Subscription hết hạn hoặc người dùng đã thu hồi quyền -> xoá khỏi DB
          if (statusCode === 404 || statusCode === 410) {
            await supabaseAdmin
              .from('push_subscriptions')
              .delete()
              .eq('id', sub.id);
            removed += 1;
          } else {
            console.error('Lỗi gửi push:', err);
          }
        }
      })
    );

    return { sent, removed };
  }

  // CHẾ ĐỘ 1: Gửi thông báo thử cho chính người dùng đang đăng nhập
  if (mode === 'test') {
    const authHeader = req.headers.get('Authorization') ?? '';
    const token = authHeader.replace(/^Bearer\s+/i, '').trim();
    if (!token) {
      return jsonResponse({ error: 'Chưa đăng nhập' }, 401);
    }

    const { data: userData, error: userErr } =
      await supabaseAdmin.auth.getUser(token);
    if (userErr || !userData.user) {
      return jsonResponse({ error: 'Phiên đăng nhập không hợp lệ' }, 401);
    }

    const { data: subs, error: subErr } = await supabaseAdmin
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth')
      .eq('user_id', userData.user.id);

    if (subErr) {
      return jsonResponse({ error: subErr.message }, 500);
    }

    if (!subs || subs.length === 0) {
      return jsonResponse(
        { error: 'Chưa có thiết bị nào đăng ký nhận thông báo.' },
        400
      );
    }

    const today = new Date().toISOString().slice(0, 10);
    const result = await sendToSubscriptions(subs as PushSubscriptionRow[], {
      title: 'Nhắc Nè đang hoạt động! 🔔',
      body: 'Thông báo đẩy đã kết nối thành công trên thiết bị này.',
      date: today,
      isTest: true,
    });

    return jsonResponse({ ok: true, ...result });
  }

  // CHẾ ĐỘ 2: Nhắc lên kế hoạch tuần (20:00 Chủ nhật giờ VN = 13:00 UTC)
  if (mode === 'weekly-plan') {
    const expectedSecret = Deno.env.get('CRON_SECRET') ?? '';
    const providedSecret = req.headers.get('x-cron-secret') ?? '';
    if (!expectedSecret || !timingSafeEqual(providedSecret, expectedSecret)) {
      return jsonResponse({ error: 'Unauthorized cron request' }, 401);
    }

    const { data: profiles, error: profErr } = await supabaseAdmin
      .from('profiles')
      .select('id')
      .eq('weekly_plan_reminder', true);

    if (profErr) return jsonResponse({ error: profErr.message }, 500);
    const userIds = (profiles ?? []).map((p: { id: string }) => p.id);
    if (userIds.length === 0) {
      return jsonResponse({ ok: true, sent: 0, removed: 0 });
    }

    const { data: subs, error: subsErr } = await supabaseAdmin
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth')
      .in('user_id', userIds);

    if (subsErr) return jsonResponse({ error: subsErr.message }, 500);

    const res = await sendToSubscriptions((subs ?? []) as PushSubscriptionRow[], {
      title: 'Lên kế hoạch tuần mới chưa? 📅',
      body: 'Xem lại tuần vừa qua và dời việc còn dở sang tuần mới nhé!',
      isWeeklyPlan: true,
    });

    return jsonResponse({ ok: true, mode: 'weekly-plan', ...res });
  }

  // CHẾ ĐỘ 3: Cron chạy mỗi phút -> xác thực bằng CRON_SECRET
  const expectedSecret = Deno.env.get('CRON_SECRET') ?? '';
  const providedSecret = req.headers.get('x-cron-secret') ?? '';
  if (!expectedSecret || !timingSafeEqual(providedSecret, expectedSecret)) {
    return jsonResponse({ error: 'Unauthorized cron request' }, 401);
  }

  const nowIso = new Date().toISOString();
  const { data: dueTasks, error: taskErr } = await supabaseAdmin
    .from('tasks')
    .select('id, user_id, title, date, time')
    .eq('done', false)
    .eq('reminded', false)
    .not('remind_at', 'is', null)
    .lte('remind_at', nowIso)
    .limit(100);

  if (taskErr) {
    return jsonResponse({ error: taskErr.message }, 500);
  }

  const tasks = (dueTasks ?? []) as DueTaskRow[];
  let totalSent = 0;
  let totalRemoved = 0;

  if (tasks.length > 0) {
    // Gom danh sách user_id cần gửi để query push_subscriptions chỉ 1 lần
    const userIds = Array.from(new Set(tasks.map((t) => t.user_id)));
    const { data: allSubs, error: subsErr } = await supabaseAdmin
      .from('push_subscriptions')
      .select('id, user_id, endpoint, p256dh, auth')
      .in('user_id', userIds);

    if (subsErr) {
      return jsonResponse({ error: subsErr.message }, 500);
    }

    const subsByUser = new Map<string, PushSubscriptionRow[]>();
    for (const sub of (allSubs ?? []) as PushSubscriptionRow[]) {
      const arr = subsByUser.get(sub.user_id) ?? [];
      arr.push(sub);
      subsByUser.set(sub.user_id, arr);
    }

    for (const task of tasks) {
      const userSubs = subsByUser.get(task.user_id) ?? [];
      if (userSubs.length > 0) {
        const shortTime = task.time ? task.time.slice(0, 5) : '';
        const res = await sendToSubscriptions(userSubs, {
          title: task.title,
          body: shortTime
            ? `Nhắc việc lúc ${shortTime} · Nhắc Nè`
            : 'Đã đến giờ làm việc này · Nhắc Nè',
          taskId: task.id,
          date: task.date,
          time: shortTime,
        });
        totalSent += res.sent;
        totalRemoved += res.removed;
      }

      await supabaseAdmin
        .from('tasks')
        .update({ reminded: true })
        .eq('id', task.id);
    }
  }

  // Quét thêm sự kiện nhóm chung đến giờ nhắc (gửi tới toàn bộ thành viên trong nhóm)
  let sharedProcessed = 0;
  const { data: dueShared } = await supabaseAdmin
    .from('shared_lists')
    .select('id, name, location, event_date, event_time')
    .eq('reminded', false)
    .not('remind_at', 'is', null)
    .lte('remind_at', nowIso)
    .limit(50);

  if (dueShared && dueShared.length > 0) {
    for (const grp of dueShared as {
      id: string;
      name: string;
      location: string | null;
      event_date: string | null;
      event_time: string | null;
    }[]) {
      const { data: memberRows } = await supabaseAdmin
        .from('shared_list_members')
        .select('user_id')
        .eq('list_id', grp.id);

      const memberIds = (memberRows ?? []).map((m: { user_id: string }) => m.user_id);
      if (memberIds.length > 0) {
        const { data: memberSubs } = await supabaseAdmin
          .from('push_subscriptions')
          .select('id, user_id, endpoint, p256dh, auth')
          .in('user_id', memberIds);

        if (memberSubs && memberSubs.length > 0) {
          const shortTime = grp.event_time ? grp.event_time.slice(0, 5) : '';
          const locText = grp.location ? ` tại ${grp.location}` : '';
          const res = await sendToSubscriptions(
            memberSubs as PushSubscriptionRow[],
            {
              title: `${grp.name} 🎉`,
              body: shortTime
                ? `Sự kiện nhóm lúc ${shortTime}${locText} · Nhắc Nè`
                : `Sắp diễn ra sự kiện nhóm${locText} · Nhắc Nè`,
              date: grp.event_date ?? undefined,
            }
          );
          totalSent += res.sent;
          totalRemoved += res.removed;
        }
      }

      await supabaseAdmin
        .from('shared_lists')
        .update({ reminded: true })
        .eq('id', grp.id);
      sharedProcessed += 1;
    }
  }

  return jsonResponse({
    ok: true,
    processed: tasks.length + sharedProcessed,
    sent: totalSent,
    removed: totalRemoved,
  });
  } catch (err: unknown) {
    console.error('Unhandled error in send-reminders:', err);
    const msg = err instanceof Error ? err.message : String(err);
    return jsonResponse({ error: msg }, 500);
  }
});
