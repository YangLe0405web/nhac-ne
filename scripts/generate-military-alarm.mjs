import { mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

/**
 * Tạo file âm thanh kèn hiệu báo thức quân đội (Military Reveille Bugle)
 * Định dạng: PCM 16-bit mono, 22050 Hz, độ dài ~27 giây (< 30 giây chuẩn iOS Local Notification).
 */

const SAMPLE_RATE = 22050;

// Tần số chuẩn của kèn đồng quân đội (G4, C5, E5, G5)
const NOTE = {
  REST: 0,
  G4: 392.0,
  C5: 523.25,
  E5: 659.25,
  G5: 783.99,
};

// Giai điệu kèn hiệu báo thức quân đội (Reveille - tò te tí te tò te...)
const PHRASE_A = [
  [NOTE.G4, 0.22],
  [NOTE.C5, 0.22],
  [NOTE.E5, 0.14],
  [NOTE.C5, 0.14],
  [NOTE.G4, 0.24],
  [NOTE.E5, 0.42],
  [NOTE.REST, 0.08],
  [NOTE.C5, 0.2],
  [NOTE.E5, 0.14],
  [NOTE.C5, 0.14],
  [NOTE.G4, 0.24],
  [NOTE.E5, 0.42],
  [NOTE.REST, 0.08],
  [NOTE.C5, 0.2],
  [NOTE.E5, 0.14],
  [NOTE.C5, 0.14],
  [NOTE.G4, 0.22],
  [NOTE.C5, 0.48],
  [NOTE.REST, 0.18],
];

const PHRASE_B = [
  [NOTE.E5, 0.22],
  [NOTE.E5, 0.14],
  [NOTE.E5, 0.14],
  [NOTE.E5, 0.14],
  [NOTE.E5, 0.22],
  [NOTE.G5, 0.36],
  [NOTE.E5, 0.22],
  [NOTE.C5, 0.22],
  [NOTE.E5, 0.22],
  [NOTE.C5, 0.22],
  [NOTE.E5, 0.22],
  [NOTE.C5, 0.22],
  [NOTE.G4, 0.5],
  [NOTE.REST, 0.22],
];

// Lặp lại 3 chu kỳ để đủ ~26 giây (dưới giới hạn 30 giây của iOS UNNotificationSound)
const SCORE = [
  ...PHRASE_A,
  ...PHRASE_B,
  ...PHRASE_A,
  ...PHRASE_B,
  ...PHRASE_A,
  ...PHRASE_B,
];

function synthesizeBugleSample(freq, t, duration) {
  if (freq <= 0) return 0;

  // Envelope kèn đồng: bật nhanh, giữ mạnh, ngắt dứt khoát
  const attack = 0.018;
  const release = 0.035;
  let env = 1.0;
  if (t < attack) {
    env = t / attack;
  } else if (t > duration - release) {
    env = Math.max(0, (duration - t) / release);
  }

  // Rung nhẹ đặc trưng của kèn đồng (vibrato 5.5Hz)
  const vibrato = 1 + 0.004 * Math.sin(2 * Math.PI * 5.5 * t);
  const f = freq * vibrato;
  const phase = 2 * Math.PI * f * t;

  // Hoà âm kèn đồng (brass harmonics)
  const wave =
    0.55 * Math.sin(phase) +
    0.26 * Math.sin(2 * phase) +
    0.13 * Math.sin(3 * phase) +
    0.07 * Math.sin(4 * phase) +
    0.035 * Math.sin(5 * phase);

  return Math.tanh(wave * 1.35) * env * 0.85;
}

const totalDuration = SCORE.reduce((sum, [, dur]) => sum + dur, 0);
const totalSamples = Math.floor(totalDuration * SAMPLE_RATE);
const pcm = new Int16Array(totalSamples);

let cursor = 0;
for (const [freq, dur] of SCORE) {
  const count = Math.floor(dur * SAMPLE_RATE);
  for (let i = 0; i < count && cursor < totalSamples; i += 1) {
    const t = i / SAMPLE_RATE;
    const sample = synthesizeBugleSample(freq, t, dur);
    pcm[cursor] = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
    cursor += 1;
  }
}

// Tạo header WAV PCM 16-bit mono
const dataSize = pcm.length * 2;
const buffer = Buffer.alloc(44 + dataSize);
buffer.write('RIFF', 0);
buffer.writeUInt32LE(36 + dataSize, 4);
buffer.write('WAVE', 8);
buffer.write('fmt ', 12);
buffer.writeUInt32LE(16, 16); // Subchunk1Size
buffer.writeUInt16LE(1, 20); // AudioFormat = PCM
buffer.writeUInt16LE(1, 22); // NumChannels = 1 (mono)
buffer.writeUInt32LE(SAMPLE_RATE, 24);
buffer.writeUInt32LE(SAMPLE_RATE * 2, 28); // ByteRate
buffer.writeUInt16LE(2, 32); // BlockAlign
buffer.writeUInt16LE(16, 34); // BitsPerSample
buffer.write('data', 36);
buffer.writeUInt32LE(dataSize, 40);

for (let i = 0; i < pcm.length; i += 1) {
  buffer.writeInt16LE(pcm[i], 44 + i * 2);
}

const soundsDir = join(process.cwd(), 'public', 'sounds');
mkdirSync(soundsDir, { recursive: true });
const outPath = join(soundsDir, 'military-alarm.wav');
writeFileSync(outPath, buffer);
console.log(
  `Generated public/sounds/military-alarm.wav (${totalDuration.toFixed(1)}s, ${(buffer.length / 1024).toFixed(0)} KB)`
);
