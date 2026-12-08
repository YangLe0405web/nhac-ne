import { addDays } from 'date-fns';
import { fromDateString, toDateString } from './dateUtils';
import type { RepeatRule } from '../types/task';

/**
 * Tính ngày kế tiếp cho công việc lặp lại khi người dùng đánh dấu hoàn thành.
 * - daily: +1 ngày
 * - weekdays: T2–T5 -> +1 ngày; T6 -> +3 ngày (T2); T7 -> +2 ngày (T2); CN -> +1 ngày (T2)
 * - weekly: +7 ngày
 * - none: null
 */
export function getNextRepeatDate(
  currentDateStr: string,
  repeat: RepeatRule
): string | null {
  if (repeat === 'none') return null;

  const current = fromDateString(currentDateStr);

  if (repeat === 'daily') {
    return toDateString(addDays(current, 1));
  }

  if (repeat === 'weekly') {
    return toDateString(addDays(current, 7));
  }

  if (repeat === 'weekdays') {
    const day = current.getDay(); // 0=CN, 1=T2..5=T6, 6=T7
    if (day === 5) return toDateString(addDays(current, 3)); // T6 -> T2
    if (day === 6) return toDateString(addDays(current, 2)); // T7 -> T2
    return toDateString(addDays(current, 1)); // CN, T2..T5 -> +1
  }

  return null;
}
