import { useCallback, useEffect, useRef, useState } from 'react';
import { LocalNotifications } from '@capacitor/local-notifications';
import { startMilitaryAlarm, stopMilitaryAlarm } from '../lib/alarmAudio';
import {
  computeTaskTriggerDate,
  isNativeIosApp,
  requestNativeAlarmPermission,
  syncNativeMilitaryAlarms,
} from '../lib/nativeAlarm';
import type { Task } from '../types/task';

const ALARM_ENABLED_KEY = 'nhacne_military_alarm_enabled_v1';
const FIRED_ALARMS_KEY = 'nhacne_fired_alarms_v1';
const FIRED_TTL_MS = 24 * 60 * 60 * 1000; // Giữ lịch sử đã tắt 24 giờ
const STALE_ALARM_MS = 2 * 60 * 1000; // Quá 2 phút từ giờ hẹn = thông báo cũ, KHÔNG tự reo lại

export interface AlarmCallbacks {
  onDoneTask?: (taskId: string) => void;
  onSnoozeTask?: (taskId: string, minutes: number) => void;
}

export interface ActiveAlarm {
  id: string;
  title: string;
  timeLabel: string;
  task: Task | null; // null nếu là báo thức nghe thử
  alarmKey?: string;
}

function getTaskAlarmKey(task: Task): string {
  return `${task.id}-${task.date}-${task.time ?? ''}-${task.remindOffsetMin ?? ''}`;
}

function readFiredAlarms(): Record<string, number> {
  try {
    const raw = localStorage.getItem(FIRED_ALARMS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, number>;
    const now = Date.now();
    const cleaned: Record<string, number> = {};
    for (const [k, ts] of Object.entries(parsed)) {
      if (typeof ts === 'number' && now - ts < FIRED_TTL_MS) {
        cleaned[k] = ts;
      }
    }
    return cleaned;
  } catch {
    return {};
  }
}

function persistFiredAlarms(map: Record<string, number>): void {
  try {
    localStorage.setItem(FIRED_ALARMS_KEY, JSON.stringify(map));
  } catch {
    // ignore
  }
}

function readAlarmEnabled(): boolean {
  try {
    const raw = localStorage.getItem(ALARM_ENABLED_KEY);
    if (raw === 'false') return false;
  } catch {
    // ignore
  }
  return true; // Mặc định BẬT chuông báo thức quân đội
}

export function useAlarmScheduler(
  tasks: Task[],
  permissionReady = true,
  callbacks?: AlarmCallbacks
) {
  const [alarmEnabled, setAlarmEnabledState] = useState<boolean>(readAlarmEnabled);
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarm | null>(null);
  const firedMapRef = useRef<Record<string, number>>(readFiredAlarms());
  const callbacksRef = useRef<AlarmCallbacks | undefined>(callbacks);
  callbacksRef.current = callbacks;

  const hasFired = useCallback((key: string): boolean => {
    const ts = firedMapRef.current[key];
    return typeof ts === 'number' && Date.now() - ts < FIRED_TTL_MS;
  }, []);

  const markFired = useCallback((key: string) => {
    firedMapRef.current[key] = Date.now();
    persistFiredAlarms(firedMapRef.current);
  }, []);

  const setAlarmEnabled = useCallback((next: boolean) => {
    setAlarmEnabledState(next);
    if (next) {
      void requestNativeAlarmPermission();
    }
    try {
      localStorage.setItem(ALARM_ENABLED_KEY, String(next));
    } catch {
      // ignore
    }
  }, []);

  const tasksRef = useRef<Task[]>(tasks);
  tasksRef.current = tasks;

  // Đồng bộ lịch chuông quân đội sang iOS/Android Native Local Notifications
  useEffect(() => {
    void syncNativeMilitaryAlarms(tasks, alarmEnabled);
  }, [tasks, alarmEnabled, permissionReady]);

  // Dọn các thông báo cũ đã qua giờ khi mở lại app để không bao giờ reo lặp
  useEffect(() => {
    if (!isNativeIosApp()) return;

    const cleanupStaleDelivered = async () => {
      try {
        const delivered = await LocalNotifications.getDeliveredNotifications();
        if (!delivered.notifications.length) return;
        const nowMs = Date.now();
        const stale = delivered.notifications.filter((n) => {
          const trigMs =
            typeof n.extra?.triggerAtMs === 'number'
              ? (n.extra.triggerAtMs as number)
              : null;
          if (trigMs !== null && nowMs - trigMs > STALE_ALARM_MS) return true;
          const taskId = typeof n.extra?.taskId === 'string' ? n.extra.taskId : null;
          if (taskId) {
            const matched = tasksRef.current.find((t) => t.id === taskId);
            if (matched?.done) return true;
            const trig = matched ? computeTaskTriggerDate(matched) : null;
            if (trig && nowMs - trig.getTime() > STALE_ALARM_MS) return true;
          }
          return false;
        });

        if (stale.length > 0) {
          for (const n of stale) {
            const taskId = typeof n.extra?.taskId === 'string' ? n.extra.taskId : null;
            const matched = taskId
              ? tasksRef.current.find((t) => t.id === taskId)
              : null;
            if (matched) markFired(getTaskAlarmKey(matched));
          }
          await LocalNotifications.removeDeliveredNotifications({
            notifications: stale,
          });
        }
      } catch {
        // ignore
      }
    };

    void cleanupStaleDelivered();
    const onVis = () => {
      if (document.visibilityState === 'visible') {
        void cleanupStaleDelivered();
      }
    };
    document.addEventListener('visibilitychange', onVis);
    return () => document.removeEventListener('visibilitychange', onVis);
  }, [markFired]);

  // Lắng nghe sự kiện bấm vào (hoặc nhận) thông báo native -> xử lý nút nhanh & bật AlarmOverlay
  useEffect(() => {
    if (!isNativeIosApp()) return;

    const openOverlayFromNotification = (
      notification: {
        id?: number;
        title?: string;
        extra?: Record<string, unknown>;
      },
      fromUserTap: boolean,
      actionId?: string
    ) => {
      const taskId =
        typeof notification.extra?.taskId === 'string'
          ? notification.extra.taskId
          : null;
      const matched = taskId
        ? tasksRef.current.find((t) => t.id === taskId) ?? null
        : null;

      const alarmKey = matched
        ? getTaskAlarmKey(matched)
        : `native-${notification.id ?? 'alarm'}-${
            typeof notification.extra?.triggerAtMs === 'number'
              ? notification.extra.triggerAtMs
              : Math.floor(Date.now() / 60000)
          }`;

      // 1. Xử lý các nút bấm nhanh ngay trên Màn hình khoá (không reo lại)
      if (actionId === 'dismiss') {
        stopMilitaryAlarm();
        markFired(alarmKey);
        setActiveAlarm(null);
        void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
        return;
      }
      if (actionId === 'done') {
        stopMilitaryAlarm();
        markFired(alarmKey);
        setActiveAlarm(null);
        if (taskId) callbacksRef.current?.onDoneTask?.(taskId);
        void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
        return;
      }
      if (actionId === 'snooze_10') {
        stopMilitaryAlarm();
        markFired(alarmKey);
        setActiveAlarm(null);
        if (taskId) callbacksRef.current?.onSnoozeTask?.(taskId, 10);
        void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
        return;
      }

      // 2. Nếu việc đã hoàn thành thì dọn banner, không reo
      if (matched?.done) {
        void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
        return;
      }

      // 3. Nếu thông báo đã quá 2 phút (hoặc thông báo cũ không còn khớp việc) -> KHÔNG reo lại!
      const isTestNoti = Boolean(notification.extra?.isTest);
      const triggerAtMs =
        typeof notification.extra?.triggerAtMs === 'number'
          ? (notification.extra.triggerAtMs as number)
          : matched
          ? computeTaskTriggerDate(matched)?.getTime() ?? null
          : null;

      if (
        (!isTestNoti && triggerAtMs === null && !matched) ||
        (triggerAtMs !== null && Date.now() - triggerAtMs > STALE_ALARM_MS)
      ) {
        markFired(alarmKey);
        void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
        return;
      }

      // 4. Nếu người dùng đã tắt chuông của lần nhắc này rồi thì không tự mở lại nữa
      if (hasFired(alarmKey)) {
        if (fromUserTap) {
          void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
        }
        return;
      }

      markFired(alarmKey);

      const now = new Date();
      const nowTime = `${String(now.getHours()).padStart(2, '0')}:${String(
        now.getMinutes()
      ).padStart(2, '0')}`;

      startMilitaryAlarm();
      setActiveAlarm({
        id: matched?.id ?? String(notification.id ?? 'native-alarm'),
        title:
          matched?.title ??
          (notification.title?.replace(/^🎺\s*(Báo thức:\s*)?/, '') ||
            'Lời nhắc Nhắc Nè'),
        timeLabel: matched?.time ?? nowTime,
        task: matched,
        alarmKey,
      });
    };

    const actionListenerPromise = LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (event) => {
        openOverlayFromNotification(event.notification, true, event.actionId);
      }
    );

    const receivedListenerPromise = LocalNotifications.addListener(
      'localNotificationReceived',
      (notification) => {
        openOverlayFromNotification(notification, false);
      }
    );

    return () => {
      void actionListenerPromise.then((h) => h.remove());
      void receivedListenerPromise.then((h) => h.remove());
    };
  }, [hasFired, markFired]);

  // Theo dõi khi đang mở app: tới đúng phút nhắc -> bật màn hình báo thức + kèn quân đội lặp liên tục
  useEffect(() => {
    if (!alarmEnabled) return;

    const checkDueAlarms = () => {
      // Chỉ tự bật màn hình chuông khi app đang thực sự hiển thị trên màn hình
      if (document.visibilityState !== 'visible') return;
      const nowMs = Date.now();
      // Trên bản app native, cửa sổ chỉ 15 giây để tránh mở app muộn bị reo lại thông báo đã qua
      const maxWindowMs = isNativeIosApp() ? 15_000 : 50_000;

      for (const task of tasks) {
        if (task.done || !task.time || task.remindOffsetMin === null) continue;
        const triggerAt = computeTaskTriggerDate(task);
        if (!triggerAt) continue;

        const diffMs = nowMs - triggerAt.getTime();
        const key = getTaskAlarmKey(task);

        // Kích hoạt nếu vừa đến giờ trong khoảng cho phép và chưa từng kêu/tắt
        if (diffMs >= 0 && diffMs <= maxWindowMs && !hasFired(key)) {
          markFired(key);
          startMilitaryAlarm();
          setActiveAlarm({
            id: task.id,
            title: task.title,
            timeLabel: task.time,
            task,
            alarmKey: key,
          });
          break;
        }
      }
    };

    const timer = window.setInterval(checkDueAlarms, 5000);
    return () => window.clearInterval(timer);
  }, [tasks, alarmEnabled, hasFired, markFired]);

  const dismissAlarm = useCallback(() => {
    stopMilitaryAlarm();
    setActiveAlarm((current) => {
      if (current?.alarmKey) {
        markFired(current.alarmKey);
      } else if (current?.task) {
        markFired(getTaskAlarmKey(current.task));
      }
      return null;
    });
    if (isNativeIosApp()) {
      void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
    }
  }, [markFired]);

  const triggerTestAlarm = useCallback(() => {
    const now = new Date();
    const hh = String(now.getHours()).padStart(2, '0');
    const mm = String(now.getMinutes()).padStart(2, '0');
    startMilitaryAlarm();
    setActiveAlarm({
      id: 'test-alarm',
      title: 'Nghe thử chuông báo thức quân đội 🎺',
      timeLabel: `${hh}:${mm}`,
      task: null,
    });
  }, []);

  const triggerAlarmForTask = useCallback(
    (task: Task) => {
      const key = getTaskAlarmKey(task);
      markFired(key);
      startMilitaryAlarm();
      setActiveAlarm({
        id: task.id,
        title: task.title,
        timeLabel: task.time ?? 'Bây giờ',
        task,
        alarmKey: key,
      });
    },
    [markFired]
  );

  return {
    alarmEnabled,
    setAlarmEnabled,
    activeAlarm,
    dismissAlarm,
    triggerTestAlarm,
    triggerAlarmForTask,
  };
}
