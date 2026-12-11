/**
 * Quản lý nhạc chuông báo thức:
 * - 4 nhạc chuông mẫu cài sẵn (Kèn quân đội, Chuông cổ điển, Giai điệu sáng, Còi kỹ thuật số)
 * - 1 nhạc chuông tự tải lên từ thiết bị (lưu an toàn trong IndexedDB, hỗ trợ tới 10MB, 0 đồng)
 */

export type RingtoneId = 'military' | 'classic' | 'gentle' | 'urgent' | 'custom';

export interface RingtonePreset {
  id: Exclude<RingtoneId, 'custom'>;
  name: string;
  emoji: string;
  subtitle: string;
}

export const RINGTONE_PRESETS: RingtonePreset[] = [
  {
    id: 'military',
    name: 'Kèn quân đội',
    emoji: '🎺',
    subtitle: 'Kèn hiệu đánh thức rõ ràng (mặc định)',
  },
  {
    id: 'classic',
    name: 'Chuông cổ điển',
    emoji: '🔔',
    subtitle: 'Tiếng chuông đồng hồ báo thức dồn dập',
  },
  {
    id: 'gentle',
    name: 'Giai điệu sáng',
    emoji: '🎵',
    subtitle: 'Hợp âm chuông gió nhẹ nhàng, thư thái',
  },
  {
    id: 'urgent',
    name: 'Còi kỹ thuật số',
    emoji: '🚨',
    subtitle: 'Tiếng bíp dứt khoát không thể ngủ quên',
  },
];

const SELECTED_RINGTONE_KEY = 'nhacne_ringtone_id_v1';
const CUSTOM_RINGTONE_NAME_KEY = 'nhacne_custom_ringtone_name_v1';
const IDB_NAME = 'nhacne_media_db';
const IDB_STORE = 'ringtones';
const CUSTOM_BLOB_KEY = 'custom_alarm_audio';
const MAX_UPLOAD_BYTES = 10 * 1024 * 1024; // 10 MB

export function getSelectedRingtoneId(): RingtoneId {
  try {
    const raw = localStorage.getItem(SELECTED_RINGTONE_KEY);
    if (
      raw === 'military' ||
      raw === 'classic' ||
      raw === 'gentle' ||
      raw === 'urgent' ||
      raw === 'custom'
    ) {
      return raw;
    }
  } catch {
    // ignore
  }
  return 'military';
}

export function setSelectedRingtoneId(id: RingtoneId): void {
  try {
    localStorage.setItem(SELECTED_RINGTONE_KEY, id);
  } catch {
    // ignore
  }
}

export function getCustomRingtoneName(): string | null {
  try {
    return localStorage.getItem(CUSTOM_RINGTONE_NAME_KEY);
  } catch {
    return null;
  }
}

export function getActiveRingtoneLabel(): string {
  const id = getSelectedRingtoneId();
  if (id === 'custom') {
    const name = getCustomRingtoneName();
    return name ? `Nhạc riêng · ${name}` : 'Nhạc chuông tự chọn';
  }
  const preset = RINGTONE_PRESETS.find((r) => r.id === id);
  return preset ? preset.name : 'Kèn quân đội';
}

function openMediaDb(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(IDB_NAME, 1);
    req.onupgradeneeded = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(IDB_STORE)) {
        db.createObjectStore(IDB_STORE);
      }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error ?? new Error('Không mở được bộ nhớ nhạc chuông'));
  });
}

export async function saveCustomRingtone(file: File): Promise<string> {
  if (!file.type.startsWith('audio/') && !/\.(mp3|wav|m4a|ogg|aac|flac)$/i.test(file.name)) {
    throw new Error('Vui lòng chọn tệp âm thanh (.mp3, .wav, .m4a, .ogg).');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('File nhạc hơi lớn (tối đa 10 MB). Bạn chọn file gọn hơn nhé.');
  }

  const db = await openMediaDb();
  await new Promise<void>((resolve, reject) => {
    const tx = db.transaction(IDB_STORE, 'readwrite');
    tx.objectStore(IDB_STORE).put(file, CUSTOM_BLOB_KEY);
    tx.oncomplete = () => resolve();
    tx.onerror = () => reject(tx.error ?? new Error('Không thể lưu file nhạc chuông'));
  });
  db.close();

  const cleanName = file.name.replace(/\.[^.]+$/, '').slice(0, 40) || 'Nhạc của bạn';
  try {
    localStorage.setItem(CUSTOM_RINGTONE_NAME_KEY, cleanName);
    localStorage.setItem(SELECTED_RINGTONE_KEY, 'custom');
  } catch {
    // ignore
  }
  return cleanName;
}

export async function getCustomRingtoneBlob(): Promise<Blob | null> {
  try {
    const db = await openMediaDb();
    const blob = await new Promise<Blob | null>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readonly');
      const req = tx.objectStore(IDB_STORE).get(CUSTOM_BLOB_KEY);
      req.onsuccess = () => resolve((req.result as Blob | undefined) ?? null);
      req.onerror = () => reject(req.error);
    });
    db.close();
    return blob;
  } catch {
    return null;
  }
}

export async function deleteCustomRingtone(): Promise<void> {
  try {
    const db = await openMediaDb();
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction(IDB_STORE, 'readwrite');
      tx.objectStore(IDB_STORE).delete(CUSTOM_BLOB_KEY);
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
    });
    db.close();
  } catch {
    // ignore
  }

  try {
    localStorage.removeItem(CUSTOM_RINGTONE_NAME_KEY);
    if (getSelectedRingtoneId() === 'custom') {
      localStorage.setItem(SELECTED_RINGTONE_KEY, 'military');
    }
  } catch {
    // ignore
  }
}
