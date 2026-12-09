/**
 * Trình phát chuông báo thức quân đội (Military Reveille Bugle) lặp liên tục
 * cho tới khi người dùng bấm tắt. Hỗ trợ rung lặp trên điện thoại Android.
 */

let audioEl: HTMLAudioElement | null = null;
let vibrateInterval: number | null = null;

export function startMilitaryAlarm(): void {
  stopMilitaryAlarm();

  try {
    const audio = new Audio('/sounds/military-alarm.wav');
    audio.loop = true;
    audio.volume = 1.0;
    audioEl = audio;
    void audio.play().catch(() => {
      // Nếu trình duyệt chặn autoplay trước khi có tương tác người dùng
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
    audioEl = null;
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
