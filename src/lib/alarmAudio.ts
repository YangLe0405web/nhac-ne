import {
  getCustomRingtoneBlob,
  getSelectedRingtoneId,
  type RingtoneId,
} from './ringtoneStorage';

/**
 * Trình phát chuông báo thức đa âm thanh:
 * - Kèn quân đội (/sounds/military-alarm.wav)
 * - 3 nhạc chuông mẫu tổng hợp bằng Web Audio API (Chuông cổ điển, Giai điệu sáng, Còi kỹ thuật số)
 * - Nhạc chuông tự tải lên từ máy (IndexedDB)
 */

let audioEl: HTMLAudioElement | null = null;
let customAudioEl: HTMLAudioElement | null = null;
let customObjectUrl: string | null = null;
let synthCtx: AudioContext | null = null;
let synthLoopTimer: number | null = null;
let previewStopTimer: number | null = null;
let vibrateInterval: number | null = null;
let audioUnlocked = false;

function ensureMilitaryAudioElement(): HTMLAudioElement {
  if (!audioEl) {
    const el = new Audio('/sounds/military-alarm.wav');
    el.loop = true;
    el.preload = 'auto';
    el.volume = 1.0;
    audioEl = el;
  }
  return audioEl;
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctor =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext })
      .webkitAudioContext;
  if (!Ctor) return null;
  if (!synthCtx) {
    synthCtx = new Ctor();
  }
  if (synthCtx.state === 'suspended') {
    void synthCtx.resume().catch(() => {});
  }
  return synthCtx;
}

function playSynthPattern(preset: 'classic' | 'gentle' | 'urgent'): void {
  const ctx = getAudioContext();
  if (!ctx) return;

  const triggerCycle = () => {
    const now = ctx.currentTime;

    if (preset === 'classic') {
      // Tiếng chuông đồng hồ báo thức reo dồn dập (xen kẽ 2 tần số cao)
      for (let i = 0; i < 12; i += 1) {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(i % 2 === 0 ? 1180 : 1480, now + i * 0.075);
        gain.gain.setValueAtTime(0.001, now + i * 0.075);
        gain.gain.exponentialRampToValueAtTime(0.32, now + i * 0.075 + 0.012);
        gain.gain.exponentialRampToValueAtTime(0.001, now + i * 0.075 + 0.07);
        osc.connect(gain).connect(ctx.destination);
        osc.start(now + i * 0.075);
        osc.stop(now + i * 0.075 + 0.075);
      }
      return;
    }

    if (preset === 'gentle') {
      // Hợp âm chuông gió êm dịu (C5 - E5 - G5 - B5 - D6)
      const notes = [523.25, 659.25, 783.99, 987.77, 1174.66];
      notes.forEach((freq, idx) => {
        const start = now + idx * 0.24;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(freq, start);
        gain.gain.setValueAtTime(0.001, start);
        gain.gain.exponentialRampToValueAtTime(0.24, start + 0.04);
        gain.gain.exponentialRampToValueAtTime(0.001, start + 0.85);
        osc.connect(gain).connect(ctx.destination);
        osc.start(start);
        osc.stop(start + 0.9);
      });
      return;
    }

    // 'urgent' – Còi kỹ thuật số 4 tiếng bíp dứt khoát
    for (let i = 0; i < 4; i += 1) {
      const start = now + i * 0.18;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.setValueAtTime(980, start);
      gain.gain.setValueAtTime(0.001, start);
      gain.gain.linearRampToValueAtTime(0.18, start + 0.01);
      gain.gain.linearRampToValueAtTime(0.001, start + 0.12);
      osc.connect(gain).connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.13);
    }
  };

  triggerCycle();
  const intervalMs = preset === 'gentle' ? 2100 : preset === 'classic' ? 1400 : 1200;
  synthLoopTimer = window.setInterval(triggerCycle, intervalMs);
}

async function playCustomRingtoneWithFallback(): Promise<void> {
  const blob = await getCustomRingtoneBlob();
  if (!blob) {
    playMilitaryFile();
    return;
  }
  try {
    if (customObjectUrl) {
      URL.revokeObjectURL(customObjectUrl);
    }
    customObjectUrl = URL.createObjectURL(blob);
    const el = new Audio(customObjectUrl);
    el.loop = true;
    el.volume = 1.0;
    customAudioEl = el;
    await el.play();
  } catch {
    playMilitaryFile();
  }
}

function playMilitaryFile(): void {
  try {
    const el = ensureMilitaryAudioElement();
    el.muted = false;
    el.currentTime = 0;
    el.loop = true;
    el.volume = 1.0;
    void el.play().catch(() => {
      // Trình duyệt chặn autoplay nếu chưa có tương tác
    });
  } catch {
    // ignore
  }
}

/**
 * Mở khoá Web Audio hoàn toàn im lặng ở lần chạm đầu tiên (chỉ phát 1 mẫu im lặng tuyệt đối 0.0)
 * Tuyệt đối KHÔNG gọi play() trên file nhạc chuông để tránh iOS tự phát tiếng khi mới mở app.
 */
export function unlockAlarmAudio(): void {
  if (audioUnlocked) return;
  try {
    const ctx = getAudioContext();
    if (ctx) {
      const buffer = ctx.createBuffer(1, 1, 22050);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      source.start(0);
      audioUnlocked = true;
    }
  } catch {
    // ignore
  }
}

export function startMilitaryAlarm(overrideId?: RingtoneId): void {
  stopMilitaryAlarm();

  const chosen = overrideId ?? getSelectedRingtoneId();
  if (chosen === 'military') {
    playMilitaryFile();
  } else if (chosen === 'custom') {
    void playCustomRingtoneWithFallback();
  } else {
    playSynthPattern(chosen);
  }

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate([500, 250, 500, 250, 700]);
      vibrateInterval = window.setInterval(() => {
        try {
          navigator.vibrate([500, 250, 500, 250, 700]);
        } catch {
          // ignore
        }
      }, 2400);
    } catch {
      // ignore
    }
  }
}

/** Nghe thử nhanh một nhạc chuông trong 4 giây trong trang Cài đặt */
export function previewRingtone(id: RingtoneId, durationMs = 4000): void {
  stopMilitaryAlarm();
  if (id === 'military') {
    playMilitaryFile();
  } else if (id === 'custom') {
    void playCustomRingtoneWithFallback();
  } else {
    playSynthPattern(id);
  }
  previewStopTimer = window.setTimeout(() => {
    stopMilitaryAlarm();
  }, durationMs);
}

export function stopMilitaryAlarm(): void {
  if (previewStopTimer !== null) {
    window.clearTimeout(previewStopTimer);
    previewStopTimer = null;
  }

  if (synthLoopTimer !== null) {
    window.clearInterval(synthLoopTimer);
    synthLoopTimer = null;
  }

  if (audioEl) {
    try {
      audioEl.pause();
      audioEl.currentTime = 0;
    } catch {
      // ignore
    }
  }

  if (customAudioEl) {
    try {
      customAudioEl.pause();
      customAudioEl.currentTime = 0;
      customAudioEl = null;
    } catch {
      // ignore
    }
  }

  if (vibrateInterval !== null) {
    window.clearInterval(vibrateInterval);
    vibrateInterval = null;
  }

  if (typeof navigator !== 'undefined' && 'vibrate' in navigator) {
    try {
      navigator.vibrate(0);
    } catch {
      // ignore
    }
  }
}
