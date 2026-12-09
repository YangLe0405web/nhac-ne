/**
 * Trình phát chuông báo thức quân đội (Military Reveille Bugle) lặp liên tục
 * cho tới khi người dùng bấm tắt.
 * Tự động unlock audio trên iOS Safari / Android Chrome ở lần chạm đầu tiên.
 */

let audioEl: HTMLAudioElement | null = null;
let vibrateInterval: number | null = null;
let audioUnlocked = false;

function ensureAudioElement(): HTMLAudioElement {
  if (!audioEl) {
    const el = new Audio('/sounds/military-alarm.wav');
    el.loop = true;
    el.preload = 'auto';
    el.volume = 1.0;
    audioEl = el;
  }
  return audioEl;
}

/** Gọi ở lần chạm đầu tiên của người dùng để iOS/Chrome cho phép phát chuông tự động khi tới giờ */
export function unlockAlarmAudio(): void {
  if (audioUnlocked) return;
  try {
    const el = ensureAudioElement();
    el.muted = true;
    const p = el.play();
    if (p) {
      p.then(() => {
        el.pause();
        el.currentTime = 0;
        el.muted = false;
        audioUnlocked = true;
      }).catch(() => {
        el.muted = false;
      });
    }
  } catch {
    // ignore
  }
}

export function startMilitaryAlarm(): void {
  stopMilitaryAlarm();

  try {
    const el = ensureAudioElement();
    el.muted = false;
    el.currentTime = 0;
    el.loop = true;
    el.volume = 1.0;
    void el.play().catch(() => {
      // Trình duyệt chặn autoplay nếu chưa có tương tác -> người dùng bấm nút trên màn hình báo thức
    });
  } catch {
    // ignore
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

export function stopMilitaryAlarm(): void {
  if (audioEl) {
    try {
      audioEl.pause();
      audioEl.currentTime = 0;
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
