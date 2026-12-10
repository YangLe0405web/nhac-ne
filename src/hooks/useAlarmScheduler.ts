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

export function useAlarmScheduler(tasks: Task[], permissionReady = true) {
  const [alarmEnabled, setAlarmEnabledState] = useState<boolean>(readAlarmEnabled);
  const [activeAlarm, setActiveAlarm] = useState<ActiveAlarm | null>(null);
  const firedMapRef = useRef<Record<string, number>>(readFiredAlarms());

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

  // Lắng nghe sự kiện bấm vào (hoặc nhận) thông báo native -> bật ngay màn hình AlarmOverlay
  useEffect(() => {
    if (!isNativeIosApp()) return;

    const openOverlayFromNotification = (
      notification: {
        id?: number;
        title?: string;
        extra?: Record<string, unknown>;
      },
      fromUserTap: boolean
    ) => {
      const taskId =
        typeof notification.extra?.taskId === 'string'
          ? notification.extra.taskId
          : null;
      const matched = taskId
        ? tasksRef.current.find((t) => t.id === taskId) ?? null
        : null;

      // Nếu việc đã hoàn thành thì không bật lại báo thức nữa
      if (matched?.done) return;

      const alarmKey = matched
        ? getTaskAlarmKey(matched)
        : `native-${notification.id ?? 'alarm'}-${Math.floor(Date.now() / 60000)}`;

      // Nếu người dùng đã tắt chuông của lần nhắc này rồi thì không tự mở lại nữa
      if (!fromUserTap && hasFired(alarmKey)) return;
      if (fromUserTap && hasFired(alarmKey)) {
        // Trường hợp thông báo đã tự tắt rồi mới bấm lại vào banner cũ -> xoá banner, không reo lại
        void LocalNotifications.removeAllDeliveredNotifications().catch(() => {});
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
        openOverlayFromNotification(event.notification, true);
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
      const nowMs = Date.now();
      for (const task of tasks) {
        if (task.done || !task.time || task.remindOffsetMin === null) continue;
        const triggerAt = computeTaskTriggerDate(task);
        if (!triggerAt) continue;

        const diffMs = nowMs - triggerAt.getTime();
        const key = getTaskAlarmKey(task);

        // Kích hoạt nếu vừa đến giờ trong khoảng 0..55 giây và chưa từng kêu/tắt
        if (diffMs >= 0 && diffMs <= 55_000 && !hasFired(key)) {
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
