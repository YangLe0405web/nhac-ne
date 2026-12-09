import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Task } from '../types/task';

export function isNativeIosApp(): boolean {
  return Capacitor.isNativePlatform();
}

/** Chuyển chuỗi UUID/id sang số nguyên dương 32-bit ổn định cho iOS LocalNotification id */
function hashTaskId(id: string): number {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) {
    hash = (hash * 31 + id.charCodeAt(i)) | 0;
  }
  return Math.abs(hash % 2000000000) + 1;
}

/** Tính mốc thời gian nhắc (Date) từ task.date, task.time và task.remindOffsetMin */
export function computeTaskTriggerDate(task: Task): Date | null {
  if (!task.time || task.remindOffsetMin === null || task.done) return null;
  const [y, m, d] = task.date.split('-').map(Number);
  const [hh, mm] = task.time.split(':').map(Number);
  if (!y || !m || !d || Number.isNaN(hh) || Number.isNaN(mm)) return null;

  const target = new Date(y, m - 1, d, hh, mm, 0, 0);
  target.setMinutes(target.getMinutes() - task.remindOffsetMin);
  return target;
}

export async function requestNativeAlarmPermission(): Promise<boolean> {
  if (!isNativeIosApp()) return false;
  try {
    const res = await LocalNotifications.requestPermissions();
    return res.display === 'granted';
  } catch {
    return false;
  }
}

/**
 * Đồng bộ toàn bộ lịch nhắc sắp tới vào iOS Local Notifications (chỉ chạy trong bản .ipa).
 * Gắn trực tiếp âm thanh chuông quân đội `military-alarm.wav` (~26 giây).
 */
export async function syncNativeMilitaryAlarms(
  tasks: Task[],
  enabled: boolean
): Promise<void> {
  if (!isNativeIosApp()) return;

  try {
    const pending = await LocalNotifications.getPending();
    if (pending.notifications.length > 0) {
      await LocalNotifications.cancel({ notifications: pending.notifications });
    }

    if (!enabled) return;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display !== 'granted') return;

    const nowMs = Date.now();
    const notifications = tasks
      .map((task) => {
        const triggerAt = computeTaskTriggerDate(task);
        if (!triggerAt || triggerAt.getTime() <= nowMs + 2000) return null;
        return {
          id: hashTaskId(task.id),
          title: `🎺 Báo thức: ${task.title}`,
          body: task.time
            ? `Đến giờ ${task.time} rồi! Mở Nhắc Nè để tắt chuông.`
            : 'Đã đến giờ thực hiện công việc này!',
          schedule: { at: triggerAt, allowWhileIdle: true },
          sound: 'military-alarm.wav',
          extra: {
            taskId: task.id,
            date: task.date,
          },
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .slice(0, 60); // iOS giới hạn tối đa 64 local notifications chờ cùng lúc

    if (notifications.length > 0) {
      await LocalNotifications.schedule({ notifications });
    }
  } catch {
    // ignore on unsupported platforms
  }
}
