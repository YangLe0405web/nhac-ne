import { calculateStreak } from './dateUtils';
import type { Task } from '../types/task';

export interface UserStreakStats {
  currentStreak: number;
  bestStreak: number;
  weekStreak: number;
  monthStreak: number;
}

function getMondayOfWeek(dateStr: string): string {
  const [y, m, d] = dateStr.split('-').map(Number);
  const dt = new Date(y, m - 1, d);
  const day = dt.getDay(); // 0=CN, 1=T2..6=T7
  const diff = day === 0 ? -6 : 1 - day;
  dt.setDate(dt.getDate() + diff);
  return `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, '0')}-${String(
    dt.getDate()
  ).padStart(2, '0')}`;
}

/**
 * Tính đầy đủ các chỉ số chuỗi lửa của người dùng:
 * - currentStreak: chuỗi ngày liên tiếp hiện tại
 * - bestStreak: chuỗi dài nhất từ trước tới nay
 * - weekStreak: số ngày hoàn thành hết việc (hoặc có việc xong) trong tuần này (T2 -> hôm nay)
 * - monthStreak: số ngày hoàn thành hết việc trong tháng này
 */
export function computeUserStreakStats(
  tasks: Task[],
  todayStr: string
): UserStreakStats {
  const currentStreak = calculateStreak(tasks, todayStr);

  // Gom việc theo từng ngày YYYY-MM-DD
  const byDate = new Map<string, { total: number; done: number }>();
  for (const t of tasks) {
    const entry = byDate.get(t.date) ?? { total: 0, done: 0 };
    entry.total += 1;
    if (t.done) entry.done += 1;
    byDate.set(t.date, entry);
  }

  // Các ngày đạt chuẩn "giữ lửa": có ít nhất 1 việc và tất cả việc trong ngày đều xong
  const completedDates = Array.from(byDate.entries())
    .filter(([, v]) => v.total > 0 && v.done === v.total)
    .map(([date]) => date)
    .sort();

  // Tính chuỗi dài nhất lịch sử (bestStreak)
  let bestStreak = currentStreak;
  let running = 0;
  let prevMs: number | null = null;
  for (const dStr of completedDates) {
    const [y, m, d] = dStr.split('-').map(Number);
    const ms = Date.UTC(y, m - 1, d);
    if (prevMs !== null && ms - prevMs === 86_400_000) {
      running += 1;
    } else {
      running = 1;
    }
    if (running > bestStreak) bestStreak = running;
    prevMs = ms;
  }

  const mondayStr = getMondayOfWeek(todayStr);
  const monthPrefix = todayStr.slice(0, 7); // YYYY-MM

  let weekStreak = 0;
  let monthStreak = 0;
  for (const dStr of completedDates) {
    if (dStr >= mondayStr && dStr <= todayStr) weekStreak += 1;
    if (dStr.startsWith(monthPrefix) && dStr <= todayStr) monthStreak += 1;
  }

  return {
    currentStreak,
    bestStreak,
    weekStreak,
    monthStreak,
  };
}
