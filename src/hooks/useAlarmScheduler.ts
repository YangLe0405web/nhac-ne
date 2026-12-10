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

export interface ActiveAlarm {
  id: string;
  title: string;
  timeLabel: string;
  task: Task | null; // null nếu là báo thức nghe thử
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
  const firedKeysRef = useRef<Set<string>>(new Set());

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

  // Đồng bộ lịch chuông quân đội sang iOS Native Local Notifications (khi chạy file .ipa)
  useEffect(() => {
    void syncNativeMilitaryAlarms(tasks, alarmEnabled);
  }, [tasks, alarmEnabled, permissionReady]);

  // Lắng nghe sự kiện bấm vào (hoặc nhận) thông báo native iOS -> bật ngay màn hình AlarmOverlay
  useEffect(() => {
    if (!isNativeIosApp()) return;

    const openOverlayFromNotification = (notification: {
      id?: number;
      title?: string;
      extra?: Record<string, unknown>;
    }) => {
      const taskId =
        typeof notification.extra?.taskId === 'string'
          ? notification.extra.taskId
          : null;
      const matched = taskId
        ? tasksRef.current.find((t) => t.id === taskId) ?? null
        : null;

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
      });
    };

    const actionListenerPromise = LocalNotifications.addListener(
      'localNotificationActionPerformed',
      (event) => {
        openOverlayFromNotification(event.notification);
      }
    );

    const receivedListenerPromise = LocalNotifications.addListener(
      'localNotificationReceived',
      (notification) => {
        openOverlayFromNotification(notification);
      }
    );

    return () => {
      void actionListenerPromise.then((h) => h.remove());
      void receivedListenerPromise.then((h) => h.remove());
    };
  }, []);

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
        const key = `${task.id}-${task.date}-${task.time}-${task.remindOffsetMin}`;

        // Kích hoạt nếu vừa đến giờ trong khoảng 0..55 giây và chưa kêu
        if (diffMs >= 0 && diffMs <= 55_000 && !firedKeysRef.current.has(key)) {
          firedKeysRef.current.add(key);
          startMilitaryAlarm();
          setActiveAlarm({
            id: task.id,
            title: task.title,
            timeLabel: task.time,
            task,
          });
          break;
        }
      }
    };

    const timer = window.setInterval(checkDueAlarms, 5000);
    return () => window.clearInterval(timer);
  }, [tasks, alarmEnabled]);

  const dismissAlarm = useCallback(() => {
    stopMilitaryAlarm();
    setActiveAlarm(null);
  }, []);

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

  const triggerAlarmForTask = useCallback((task: Task) => {
    startMilitaryAlarm();
    setActiveAlarm({
      id: task.id,
      title: task.title,
      timeLabel: task.time ?? 'Bây giờ',
      task,
    });
  }, []);

  return {
    alarmEnabled,
    setAlarmEnabled,
    activeAlarm,
    dismissAlarm,
    triggerTestAlarm,
    triggerAlarmForTask,
  };
}
