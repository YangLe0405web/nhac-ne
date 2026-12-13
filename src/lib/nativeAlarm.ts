import { Capacitor } from '@capacitor/core';
import { LocalNotifications } from '@capacitor/local-notifications';
import type { Task } from '../types/task';

const ANDROID_ALARM_CHANNEL_ID = 'nhacne_military_alarm_v3';
const OLD_ANDROID_CHANNELS = ['nhacne_military_alarm', 'nhacne_military_alarm_v2'];
export const NATIVE_ALARM_ACTION_TYPE_ID = 'NHACNE_ALARM_ACTIONS';

let actionTypesRegistered = false;
let androidChannelReady = false;

export function isNativeIosApp(): boolean {
  return Capacitor.isNativePlatform();
}

function getPlatformSoundFile(): string {
  // Android res/raw/ dùng tên resource không đuôi (tự khớp military_alarm.mp3 / .wav); iOS giữ nguyên .wav
  return Capacitor.getPlatform() === 'android'
    ? 'military_alarm'
    : 'military-alarm.wav';
}

export async function ensureNativeAlarmActionTypes(): Promise<void> {
  if (!isNativeIosApp() || actionTypesRegistered) return;
  try {
    await LocalNotifications.registerActionTypes({
      types: [
        {
          id: NATIVE_ALARM_ACTION_TYPE_ID,
          actions: [
            { id: 'done', title: '✓ Đã xong', foreground: false },
            { id: 'snooze_10', title: '⏰ Hoãn 10 phút', foreground: false },
            { id: 'dismiss', title: '🔇 Tắt chuông', destructive: true, foreground: false },
          ],
        },
      ],
    });
    actionTypesRegistered = true;
  } catch {
    // ignore
  }
}

async function ensureAndroidAlarmChannel(): Promise<void> {
  if (Capacitor.getPlatform() !== 'android' || androidChannelReady) return;
  try {
    // Dọn các kênh cũ (từng dùng importance: 5 không hợp lệ trên một số máy Android)
    for (const oldId of OLD_ANDROID_CHANNELS) {
      await LocalNotifications.deleteChannel({ id: oldId }).catch(() => {});
    }
    // Android 8–15: importance = 4 (IMPORTANCE_HIGH) là chuẩn chính thức cho chuông + popup màn hình khoá
    await LocalNotifications.createChannel({
      id: ANDROID_ALARM_CHANNEL_ID,
      name: 'Báo thức Nhắc Nè (Kèn quân đội)',
      description: 'Nhắc nhở công việc kèm chuông báo thức quân đội khi khoá màn hình',
      importance: 4,
      visibility: 1,
      sound: 'military_alarm',
      vibration: true,
      lights: true,
      lightColor: '#5B4FE0',
    });
    androidChannelReady = true;
  } catch {
    // ignore
  }
}

/** Chuyển chuỗi UUID/id sang số nguyên dương 32-bit ổn định cho LocalNotification id */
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

export async function checkNativeAlarmPermission(): Promise<boolean> {
  if (!isNativeIosApp()) return false;
  try {
    const res = await LocalNotifications.checkPermissions();
    return res.display === 'granted';
  } catch {
    return false;
  }
}

export async function requestNativeAlarmPermission(): Promise<boolean> {
  if (!isNativeIosApp()) return false;
  try {
    await ensureAndroidAlarmChannel();
    const res = await LocalNotifications.requestPermissions();
    return res.display === 'granted';
  } catch {
    return false;
  }
}

/**
 * Gửi thông báo thử trên bản iOS .ipa / Android .apk sau 5 giây kèm chuông quân đội
 * để người dùng khoá màn hình kiểm tra trực tiếp.
 */
export async function scheduleNativeTestNotification(): Promise<void> {
  if (!isNativeIosApp()) {
    throw new Error('Không phải bản app native.');
  }

  await ensureAndroidAlarmChannel();
  await ensureNativeAlarmActionTypes();

  let granted = await checkNativeAlarmPermission();
  if (!granted) {
    granted = await requestNativeAlarmPermission();
  }
  if (!granted) {
    throw new Error(
      'Chưa được cấp quyền thông báo. Vào Cài đặt điện thoại → Ứng dụng → Nhắc Nè → bật Thông báo nhé.'
    );
  }

  const triggerAt = new Date(Date.now() + 5000);
  const isAndroid = Capacitor.getPlatform() === 'android';

  const testPayload = {
    id: 999999,
    title: '🎺 Nhắc Nè · Thử chuông quân đội',
    body: 'Giữ thông báo để Tắt chuông, hoặc bấm vào để mở màn hình báo thức!',
    sound: getPlatformSoundFile(),
    channelId: isAndroid ? ANDROID_ALARM_CHANNEL_ID : undefined,
    actionTypeId: NATIVE_ALARM_ACTION_TYPE_ID,
    ...(isAndroid ? { foreground: true } : {}),
    extra: {
      isTest: true,
      triggerAtMs: triggerAt.getTime(),
    },
  };

  try {
    await LocalNotifications.schedule({
      notifications: [
        {
          ...testPayload,
          schedule: { at: triggerAt, allowWhileIdle: true },
        },
      ],
    });
  } catch {
    // Fallback nếu máy Android chặn exact alarm
    await LocalNotifications.schedule({
      notifications: [
        {
          ...testPayload,
          schedule: { at: triggerAt, allowWhileIdle: false },
        },
      ],
    });
  }
}

/**
 * Đồng bộ toàn bộ lịch nhắc sắp tới vào iOS/Android Local Notifications.
 * Gắn trực tiếp âm thanh chuông quân đội (~22 giây).
 */
export async function syncNativeMilitaryAlarms(
  tasks: Task[],
  enabled: boolean
): Promise<void> {
  if (!isNativeIosApp()) return;

  try {
    await ensureAndroidAlarmChannel();
    await ensureNativeAlarmActionTypes();

    const pending = await LocalNotifications.getPending();
    const toCancel = pending.notifications.filter((n) => n.id !== 999999);
    if (toCancel.length > 0) {
      await LocalNotifications.cancel({ notifications: toCancel });
    }

    if (!enabled) return;

    const perm = await LocalNotifications.checkPermissions();
    if (perm.display === 'prompt') {
      const req = await LocalNotifications.requestPermissions();
      if (req.display !== 'granted') return;
    } else if (perm.display !== 'granted') {
      return;
    }

    const nowMs = Date.now();
    const isAndroid = Capacitor.getPlatform() === 'android';
    const soundFile = getPlatformSoundFile();

    const notifications = tasks
      .map((task) => {
        const triggerAt = computeTaskTriggerDate(task);
        if (!triggerAt || triggerAt.getTime() <= nowMs + 1000) return null;
        return {
          id: hashTaskId(task.id),
          title: `🎺 Báo thức: ${task.title}`,
          body: task.time
            ? `Đến giờ ${task.time} rồi! Bấm vào hoặc giữ thông báo để Tắt / Hoãn.`
            : 'Đã đến giờ thực hiện công việc này!',
          schedule: { at: triggerAt, allowWhileIdle: true },
          sound: soundFile,
          channelId: isAndroid ? ANDROID_ALARM_CHANNEL_ID : undefined,
          actionTypeId: NATIVE_ALARM_ACTION_TYPE_ID,
          ...(isAndroid ? { foreground: true } : {}),
          extra: {
            taskId: task.id,
            date: task.date,
            triggerAtMs: triggerAt.getTime(),
          },
        };
      })
      .filter((item): item is NonNullable<typeof item> => item !== null)
      .slice(0, 60);

    if (notifications.length > 0) {
      try {
        await LocalNotifications.schedule({ notifications });
      } catch {
        // Fallback nếu máy Android chưa cấp quyền exact alarm
        await LocalNotifications.schedule({
          notifications: notifications.map((n) => ({
            ...n,
            schedule: { ...n.schedule, allowWhileIdle: false },
          })),
        });
      }
    }
  } catch {
    // ignore on unsupported platforms
  }
}
