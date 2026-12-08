import {
  addDays,
  format,
  isSameDay,
  parseISO,
  startOfWeek,
  subDays,
} from 'date-fns';
import { vi } from 'date-fns/locale';
import type { Task } from '../types/task';

export const DEFAULT_TIMEZONE = 'Asia/Ho_Chi_Minh';

export function getTodayDateString(referenceDate: Date = new Date()): string {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone: DEFAULT_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).formatToParts(referenceDate);

  const year = parts.find((p) => p.type === 'year')?.value ?? '2026';
  const month = parts.find((p) => p.type === 'month')?.value ?? '01';
  const day = parts.find((p) => p.type === 'day')?.value ?? '01';
  return `${year}-${month}-${day}`;
}

export function toDateString(date: Date): string {
  return format(date, 'yyyy-MM-dd');
}

export function fromDateString(dateStr: string): Date {
  return parseISO(dateStr);
}

function capitalizeWords(str: string): string {
  return str
    .trim()
    .split(' ')
    .map((word) => (word ? word[0].toUpperCase() + word.slice(1) : word))
    .join(' ');
}

/** Trả về tên thứ viết hoa chuẩn: "Thứ Ba", "Chủ Nhật" */
export function formatVietnameseWeekday(dateStr: string): string {
  const date = fromDateString(dateStr);
  return capitalizeWords(format(date, 'EEEE', { locale: vi }));
}

/** Trả về ngày tháng: "8 tháng 12" */
export function formatVietnameseDayMonth(dateStr: string): string {
  const date = fromDateString(dateStr);
  return format(date, "d 'tháng' M", { locale: vi });
}

/** Format tiêu đề ngày đầy đủ: "Thứ Ba, 8 tháng 12" */
export function formatVietnameseHeaderDate(dateStr: string): string {
  return `${formatVietnameseWeekday(dateStr)}, ${formatVietnameseDayMonth(dateStr)}`;
}

/** Format tiêu đề ngày trong tab Tuần: "Hôm nay, 8/12" hoặc "Thứ Tư, 9/12" */
export function formatWeekDayHeading(
  dateStr: string,
  todayStr: string = getTodayDateString()
): string {
  const date = fromDateString(dateStr);
  const shortDm = format(date, 'd/M');
  if (dateStr === todayStr) {
    return `Hôm nay, ${shortDm}`;
  }
  return `${formatVietnameseWeekday(dateStr)}, ${shortDm}`;
}

/** Format nút ngày trong bottom sheet: "Thứ Ba, 8/12" */
export function formatShortDateButton(dateStr: string): string {
  const date = fromDateString(dateStr);
  return `${formatVietnameseWeekday(dateStr)}, ${format(date, 'd/M')}`;
}

/** Nhãn ngắn thân thiện cho chip preview */
export function formatFriendlyDateLabel(
  dateStr: string,
  referenceDateStr: string = getTodayDateString()
): string {
  const target = fromDateString(dateStr);
  const ref = fromDateString(referenceDateStr);

  if (isSameDay(target, ref)) return 'Hôm nay';
  if (isSameDay(target, addDays(ref, 1))) return 'Ngày mai';
  if (isSameDay(target, addDays(ref, 2))) return 'Ngày kia';
  if (isSameDay(target, addDays(ref, -1))) return 'Hôm qua';

  const dayOfWeek = target.getDay();
  const shortWeekday = dayOfWeek === 0 ? 'CN' : `T${dayOfWeek + 1}`;
  return `${shortWeekday}, ${format(target, 'dd/MM')}`;
}

/** Lấy danh sách 7 ngày trong tuần (Thứ 2 -> Chủ Nhật) chứa anchorDateStr */
export function getWeekDays(anchorDateStr: string): {
  dateStr: string;
  date: Date;
  shortLabel: string;
  dayNumber: number;
}[] {
  const anchor = fromDateString(anchorDateStr);
  const monday = startOfWeek(anchor, { weekStartsOn: 1 });
  const labels = ['T2', 'T3', 'T4', 'T5', 'T6', 'T7', 'CN'];

  return labels.map((shortLabel, index) => {
    const date = addDays(monday, index);
    return {
      dateStr: toDateString(date),
      date,
      shortLabel,
      dayNumber: date.getDate(),
    };
  });
}

/** Format tiêu đề khoảng tuần giống thiết kế: "7 – 13 tháng 12" */
export function formatWeekRangeLabel(anchorDateStr: string): string {
  const days = getWeekDays(anchorDateStr);
  const first = days[0].date;
  const last = days[6].date;
  if (first.getMonth() === last.getMonth()) {
    return `${format(first, 'd')} – ${format(last, "d 'tháng' M")}`;
  }
  return `${format(first, 'd/M')} – ${format(last, 'd/M')}`;
}

/** Tính số ngày liên tiếp hoàn thành hết việc trong ngày */
export function calculateStreak(
  tasks: Task[],
  todayStr: string = getTodayDateString()
): number {
  const byDate = new Map<string, Task[]>();
  for (const t of tasks) {
    const arr = byDate.get(t.date) ?? [];
    arr.push(t);
    byDate.set(t.date, arr);
  }

  let streak = 0;
  let cursor = fromDateString(todayStr);

  // Nếu hôm nay đã có việc và xong hết -> tính cả hôm nay; nếu chưa xong hết thì kiểm tra từ hôm qua
  const todayTasks = byDate.get(todayStr) ?? [];
  const todayComplete =
    todayTasks.length > 0 && todayTasks.every((t) => t.done);

  if (todayComplete) {
    streak += 1;
    cursor = subDays(cursor, 1);
  } else {
    cursor = subDays(cursor, 1);
  }

  for (let i = 0; i < 365; i += 1) {
    const key = toDateString(cursor);
    const dayTasks = byDate.get(key) ?? [];
    if (dayTasks.length > 0 && dayTasks.every((t) => t.done)) {
      streak += 1;
      cursor = subDays(cursor, 1);
    } else {
      break;
    }
  }

  return streak;
}
