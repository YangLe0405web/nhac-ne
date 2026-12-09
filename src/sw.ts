import { precacheAndRoute } from 'workbox-precaching';

interface SWNotificationAction {
  action: string;
  title: string;
}

interface SWNotificationOptions extends NotificationOptions {
  actions?: SWNotificationAction[];
  renotify?: boolean;
  vibrate?: number[];
}

interface SWPushEvent extends Event {
  data?: {
    json(): unknown;
    text(): string;
  };
  waitUntil(promise: Promise<unknown>): void;
}

interface SWNotificationClickEvent extends Event {
  action: string;
  notification: Notification & { data?: Record<string, unknown> };
  waitUntil(promise: Promise<unknown>): void;
}

interface SWClient {
  url: string;
  focus(): Promise<SWClient>;
  navigate?(url: string): Promise<SWClient | null>;
}

interface SWGlobalScope {
  __WB_MANIFEST: Array<{ url: string; revision: string | null }>;
  registration: ServiceWorkerRegistration;
  clients: {
    matchAll(options?: {
      type?: 'window' | 'worker' | 'sharedworker' | 'all';
      includeUncontrolled?: boolean;
    }): Promise<SWClient[]>;
    openWindow(url: string): Promise<SWClient | null>;
  };
  skipWaiting(): Promise<void>;
  addEventListener(type: 'push', listener: (event: SWPushEvent) => void): void;
  addEventListener(
    type: 'notificationclick',
    listener: (event: SWNotificationClickEvent) => void
  ): void;
  addEventListener(type: string, listener: (event: Event) => void): void;
}

declare const self: SWGlobalScope;

// Precache toàn bộ asset do vite-plugin-pwa inject (phải giữ nguyên cú pháp self.__WB_MANIFEST)
precacheAndRoute(self.__WB_MANIFEST);

self.addEventListener('install', () => {
  void self.skipWaiting();
});

self.addEventListener('push', (event: SWPushEvent) => {
  let payload: {
    title?: string;
    body?: string;
    taskId?: string;
    date?: string;
    time?: string;
    isTest?: boolean;
    isWeeklyPlan?: boolean;
  } = {};

  try {
    if (event.data) {
      payload = event.data.json() as typeof payload;
    }
  } catch {
    payload = {
      title: 'Nhắc Nè',
      body: event.data?.text() ?? 'Bạn có một lời nhắc mới',
    };
  }

  const title = payload.title || 'Nhắc Nè';
  const options: SWNotificationOptions = {
    body: payload.body || 'Đã đến giờ thực hiện công việc này',
    icon: '/pwa-192x192.png',
    badge: '/pwa-192x192.png',
    tag: payload.taskId ? `task-${payload.taskId}` : 'nhac-ne-general',
    renotify: true,
    requireInteraction: true,
    vibrate: [300, 150, 300, 150, 500],
    data: {
      taskId: payload.taskId ?? null,
      date: payload.date ?? null,
      isWeeklyPlan: Boolean(payload.isWeeklyPlan),
    },
  };

  // Android Chrome hỗ trợ actions ("Xong" / "Hoãn 10 phút"), iOS không hỗ trợ sẽ tự bỏ qua an toàn
  if (!payload.isTest && payload.taskId) {
    options.actions = [
      { action: 'done', title: 'Xong' },
      { action: 'snooze', title: 'Hoãn 10 phút' },
    ];
  }

  event.waitUntil(
    self.registration.showNotification(title, options).catch(() => {
      // Fallback nếu trình duyệt từ chối trường actions
      const { actions: _ignored, ...safeOptions } = options;
      return self.registration.showNotification(title, safeOptions);
    })
  );
});

self.addEventListener('notificationclick', (event: SWNotificationClickEvent) => {
  event.notification.close();

  const data = event.notification.data ?? {};
  const date = typeof data.date === 'string' ? data.date : '';
  const taskId = typeof data.taskId === 'string' ? data.taskId : '';
  const isWeeklyPlan = Boolean(data.isWeeklyPlan);
  const action = event.action; // '' | 'done' | 'snooze'

  const params = new URLSearchParams();
  if (isWeeklyPlan) params.set('weeklyPlan', '1');
  if (date) params.set('date', date);
  if (taskId && (action === 'done' || action === 'snooze')) {
    params.set('action', action);
    params.set('taskId', taskId);
  } else if (taskId) {
    // Khi bấm thẳng vào thông báo việc -> mở màn hình báo thức + chuông quân đội
    params.set('alarm', '1');
    params.set('taskId', taskId);
  }

  const query = params.toString();
  const targetUrl = query ? `/?${query}` : '/';

  event.waitUntil(
    self.clients
      .matchAll({ type: 'window', includeUncontrolled: true })
      .then(async (clientList) => {
        for (const client of clientList) {
          if ('focus' in client) {
            if (client.navigate) {
              await client.navigate(targetUrl).catch(() => null);
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(targetUrl);
      })
  );
});
