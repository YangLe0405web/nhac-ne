import { isNativeIosApp } from './nativeAlarm';
import { supabase } from './supabase';

export const VAPID_PUBLIC_KEY =
  import.meta.env.VITE_VAPID_PUBLIC_KEY?.trim() ?? '';

export function isIosDevice(): boolean {
  if (typeof navigator === 'undefined') return false;
  const ua = navigator.userAgent || '';
  const isClassicIos = /iPad|iPhone|iPod/i.test(ua);
  const isIpadOs =
    navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1;
  return isClassicIos || isIpadOs;
}

export function isStandaloneMode(): boolean {
  if (typeof window === 'undefined') return false;
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia('(display-mode: standalone)').matches ||
    Boolean(nav.standalone)
  );
}

/** Phát hiện iPhone/iPad mở bằng Safari nhưng chưa cài lên Màn hình chính (không tính bản app .ipa) */
export function needsIosHomeScreenInstall(): boolean {
  if (isNativeIosApp()) return false;
  return isIosDevice() && !isStandaloneMode();
}

export function isPushSupported(): boolean {
  if (isNativeIosApp()) return true;
  return (
    typeof window !== 'undefined' &&
    'serviceWorker' in navigator &&
    'PushManager' in window &&
    'Notification' in window
  );
}

export function urlBase64ToUint8Array(base64String: string): Uint8Array<ArrayBuffer> {
  const padding = '='.repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, '+').replace(/_/g, '/');
  const rawData = window.atob(base64);
  const buffer = new ArrayBuffer(rawData.length);
  const outputArray = new Uint8Array(buffer);
  for (let i = 0; i < rawData.length; i += 1) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray;
}

export async function getCurrentPushSubscription(): Promise<PushSubscription | null> {
  if (!isPushSupported()) return null;
  const registration = await navigator.serviceWorker.ready;
  return registration.pushManager.getSubscription();
}

export async function subscribeToPush(userId: string): Promise<PushSubscription> {
  if (!isPushSupported()) {
    throw new Error('Trình duyệt này không hỗ trợ thông báo đẩy Web Push.');
  }
  if (!supabase) {
    throw new Error('Chưa cấu hình Supabase (.env.local).');
  }
  if (!VAPID_PUBLIC_KEY) {
    throw new Error(
      'Chưa có VITE_VAPID_PUBLIC_KEY trong .env.local. Hãy tạo VAPID keys trước nhé.'
    );
  }

  const permission = await Notification.requestPermission();
  if (permission !== 'granted') {
    throw new Error(
      'Bạn đã từ chối quyền thông báo. Hãy bật lại trong cài đặt trình duyệt.'
    );
  }

  const registration = await navigator.serviceWorker.ready;
  let subscription = await registration.pushManager.getSubscription();

  if (!subscription) {
    subscription = await registration.pushManager.subscribe({
      userVisibleOnly: true,
      applicationServerKey: urlBase64ToUint8Array(VAPID_PUBLIC_KEY),
    });
  }

  const json = subscription.toJSON();
  const endpoint = json.endpoint;
  const p256dh = json.keys?.p256dh;
  const auth = json.keys?.auth;

  if (!endpoint || !p256dh || !auth) {
    throw new Error('Không thể đọc khoá mã hoá PushSubscription.');
  }

  const { error } = await supabase.from('push_subscriptions').upsert(
    {
      user_id: userId,
      endpoint,
      p256dh,
      auth,
      user_agent: navigator.userAgent.slice(0, 250),
    },
    { onConflict: 'endpoint' }
  );

  if (error) throw error;
  return subscription;
}

export async function unsubscribeFromPush(): Promise<void> {
  const subscription = await getCurrentPushSubscription();
  if (!subscription) return;

  const endpoint = subscription.endpoint;
  await subscription.unsubscribe();

  if (supabase) {
    await supabase
      .from('push_subscriptions')
      .delete()
      .eq('endpoint', endpoint);
  }
}

export async function sendTestPushNotification(): Promise<void> {
  if (!supabase) {
    throw new Error('Chưa cấu hình Supabase.');
  }

  const { data: sessionData } = await supabase.auth.getSession();
  const accessToken = sessionData.session?.access_token;
  if (!accessToken) {
    throw new Error('Phiên đăng nhập đã hết hạn, hãy đăng nhập lại nhé.');
  }

  const { data, error } = await supabase.functions.invoke('send-reminders', {
    body: { mode: 'test' },
    headers: {
      Authorization: `Bearer ${accessToken}`,
    },
  });

  if (error) {
    // Đọc chi tiết lỗi JSON từ Edge Function thay vì chỉ hiện "non-2xx status code"
    let detail = error.message || 'Không thể gửi thông báo thử.';
    try {
      const ctx = (error as { context?: Response }).context;
      if (ctx) {
        const errJson = (await ctx.json()) as { error?: string };
        if (errJson?.error) detail = errJson.error;
      }
    } catch {
      // ignore parse error
    }
    throw new Error(detail);
  }

  if (data && typeof data === 'object' && 'error' in data) {
    throw new Error(String((data as { error: string }).error));
  }
}
