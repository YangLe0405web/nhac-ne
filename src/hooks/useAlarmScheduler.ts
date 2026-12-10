import { useCallback, useEffect, useRef, useState } from 'react';
import { startMilitaryAlarm, stopMilitaryAlarm } from '../lib/alarmAudio';
import {
  computeTaskTriggerDate,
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

  // Đồng bộ lịch chuông quân đội sang iOS Native Local Notifications (khi chạy file .ipa)
  useEffect(() => {
    void syncNativeMilitaryAlarms(tasks, alarmEnabled);
  }, [tasks, alarmEnabled, permissionReady]);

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
