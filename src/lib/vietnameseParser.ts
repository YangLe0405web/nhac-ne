import { addDays, format, isValid } from 'date-fns';
import { formatFriendlyDateLabel, fromDateString, toDateString } from './dateUtils';

export interface ParsedQuickTask {
  title: string;
  rawInput: string;
  date: string | null; // YYYY-MM-DD
  dateLabel: string | null;
  time: string | null; // HH:mm
  timeLabel: string | null;
}

export interface ParseOptions {
  /** Ngày tham chiếu dạng YYYY-MM-DD (mặc định là hôm nay). Dùng cho test ổn định. */
  referenceDate?: string;
  ignoreDate?: boolean;
  ignoreTime?: boolean;
}

type DayPeriod = 'sang' | 'trua' | 'chieu' | 'toi' | 'dem' | null;

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

function normalizeSpaces(text: string): string {
  return text
    .replace(/\s+/g, ' ')
    .replace(/^[\s,.\-–—:;]+|[\s,.\-–—:;]+$/g, '')
    .trim();
}

function normalizePeriod(raw: string | undefined): DayPeriod {
  if (!raw) return null;
  const lower = raw.toLowerCase();
  if (lower === 'sáng' || lower === 'sang') return 'sang';
  if (lower === 'trưa' || lower === 'trua') return 'trua';
  if (lower === 'chiều' || lower === 'chieu') return 'chieu';
  if (lower === 'tối' || lower === 'toi') return 'toi';
  if (lower === 'đêm' || lower === 'dem' || lower === 'khuya') return 'dem';
  return null;
}

function applyPeriodToHour(hour: number, period: DayPeriod): number {
  if (hour >= 13) return hour; // Đã là định dạng 24h
  if (period === 'chieu' || period === 'toi' || period === 'dem') {
    if (hour >= 1 && hour <= 11) return hour + 12;
  }
  if (period === 'trua') {
    if (hour >= 1 && hour <= 3) return hour + 12;
  }
  if (period === 'sang') {
    if (hour === 12) return 0;
  }
  return hour;
}

/**
 * Tìm ngày gần nhất ứng với thứ trong tuần (JS getDay: 0=CN, 1=T2..6=T7)
 */
function resolveNearestWeekday(refDate: Date, targetJsDay: number, nextWeek: boolean): Date {
  const currentDay = refDate.getDay();
  let diff = (targetJsDay - currentDay + 7) % 7;
  if (nextWeek) {
    diff = diff === 0 ? 7 : diff + 7;
  }
  return addDays(refDate, diff);
}

/**
 * Parser tiếng Việt tự nhiên cho ô thêm việc nhanh.
 *
 * Ví dụ hỗ trợ:
 * - "mai 8h đi chợ"        -> ngày mai 08:00, title "đi chợ"
 * - "8h30 tối nay họp"     -> hôm nay 20:30, title "họp"
 * - "chiều mai 3h gọi mẹ"  -> ngày mai 15:00, title "gọi mẹ"
 * - "thứ 6 nộp bài"        -> thứ Sáu gần nhất, title "nộp bài"
 * - "15/12 sinh nhật Lan"  -> ngày 15/12, title "sinh nhật Lan"
 * - "mốt 7h chạy bộ"       -> ngày kia 07:00, title "chạy bộ"
 */
export function parseVietnameseTask(
  input: string,
  options: ParseOptions = {}
): ParsedQuickTask {
  const rawInput = input.trim();
  if (!rawInput) {
    return {
      title: '',
      rawInput: '',
      date: null,
      dateLabel: null,
      time: null,
      timeLabel: null,
    };
  }

  const refDateStr =
    options.referenceDate ?? format(new Date(), 'yyyy-MM-dd');
  const refDate = fromDateString(refDateStr);

  let working = rawInput;
  let detectedDate: string | null = null;
  let detectedPeriod: DayPeriod = null;
  let detectedHour: number | null = null;
  let detectedMinute = 0;

  // 1. Bắt ngày dạng DD/MM hoặc DD/MM/YYYY (vd: "15/12", "05/01/2027")
  const explicitDateRegex =
    /(?:^|\s)(?:ngày\s+)?(\d{1,2})\/(\d{1,2})(?:\/(\d{4}))?(?=\s|$|[,.])/i;
  const explicitDateMatch = working.match(explicitDateRegex);
  if (explicitDateMatch) {
    const day = Number(explicitDateMatch[1]);
    const month = Number(explicitDateMatch[2]);
    let year = explicitDateMatch[3]
      ? Number(explicitDateMatch[3])
      : refDate.getFullYear();

    if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
      let candidate = new Date(year, month - 1, day);
      // Kiểm tra ngày có thực sự tồn tại (tránh 31/02 bị tràn sang tháng 3)
      if (
        isValid(candidate) &&
        candidate.getDate() === day &&
        candidate.getMonth() === month - 1
      ) {
        // Nếu người dùng không ghi năm và ngày đó đã qua trong năm nay -> chuyển sang năm sau
        if (!explicitDateMatch[3] && toDateString(candidate) < refDateStr) {
          year += 1;
          candidate = new Date(year, month - 1, day);
        }
        if (!options.ignoreDate) {
          detectedDate = toDateString(candidate);
          working = working.replace(explicitDateMatch[0], ' ');
        }
      }
    }
  }

  // 2. Bắt cụm buổi + ngày tương đối (vd: "tối nay", "chiều mai", "sáng mốt", "hôm nay", "ngày mai", "mai", "mốt", "ngày kia")
  const periodDayRegex =
    /(?:^|\s)(?:(sáng|trưa|chiều|tối|đêm|khuya)\s+)?(hôm nay|nay|ngày mai|mai|ngày kia|kia|ngày mốt|mốt)(?=\s|$|[,.])/i;
  const periodDayMatch = working.match(periodDayRegex);
  if (periodDayMatch) {
    const period = normalizePeriod(periodDayMatch[1]);
    const dayWord = periodDayMatch[2].toLowerCase();

    if (period && !detectedPeriod) {
      detectedPeriod = period;
    }

    let offsetDays: number | null = null;
    if (dayWord === 'hôm nay' || dayWord === 'nay') offsetDays = 0;
    else if (dayWord === 'ngày mai' || dayWord === 'mai') offsetDays = 1;
    else if (
      dayWord === 'ngày mốt' ||
      dayWord === 'mốt' ||
      dayWord === 'ngày kia' ||
      dayWord === 'kia'
    ) {
      offsetDays = 2;
    }

    if (offsetDays !== null && !detectedDate && !options.ignoreDate) {
      detectedDate = toDateString(addDays(refDate, offsetDays));
      working = working.replace(periodDayMatch[0], ' ');
    } else if (period && !options.ignoreTime) {
      // Nếu ignoreDate nhưng vẫn có buổi đi kèm giờ
      working = working.replace(periodDayMatch[1], ' ');
    }
  }

  // 3. Bắt thứ trong tuần (vd: "thứ 6", "thứ sáu", "t6", "chủ nhật", "cn", có thể kèm buổi hoặc "tuần sau")
  if (!detectedDate && !options.ignoreDate) {
    const weekdayRegex =
      /(?:^|\s)(?:(sáng|trưa|chiều|tối|đêm)\s+)?(?:(thứ|t)\s*([2-7]|hai|ba|tư|tu|năm|nam|sáu|sau|bảy|bay)|(chủ nhật|chu nhat|cn))(?:\s+(tuần sau|tuan sau))?(?=\s|$|[,.])/i;
    const weekdayMatch = working.match(weekdayRegex);
    if (weekdayMatch) {
      const period = normalizePeriod(weekdayMatch[1]);
      if (period && !detectedPeriod) detectedPeriod = period;

      let jsDay: number | null = null;
      if (weekdayMatch[4]) {
        jsDay = 0; // Chủ nhật
      } else if (weekdayMatch[3]) {
        const token = weekdayMatch[3].toLowerCase();
        const map: Record<string, number> = {
          '2': 1,
          hai: 1,
          '3': 2,
          ba: 2,
          '4': 3,
          tư: 3,
          tu: 3,
          '5': 4,
          năm: 4,
          nam: 4,
          '6': 5,
          sáu: 5,
          sau: 5,
          '7': 6,
          bảy: 6,
          bay: 6,
        };
        jsDay = map[token] ?? null;
      }

      if (jsDay !== null) {
        const nextWeek = Boolean(weekdayMatch[5]);
        detectedDate = toDateString(resolveNearestWeekday(refDate, jsDay, nextWeek));
        working = working.replace(weekdayMatch[0], ' ');
      }
    }
  }

  // 4. Bắt giờ: "8h", "8h30", "8g15", "8 giờ 30", "14:30", có thể kèm buổi trước hoặc sau
  if (!options.ignoreTime) {
    const timeRegex =
      /(?:^|\s)(?:(sáng|trưa|chiều|tối|đêm|khuya)\s+)?(?:lúc\s+)?(\d{1,2})\s*(?:(h|g|giờ)\s*(\d{1,2})?|:\s*(\d{2}))(?:\s*(sáng|trưa|chiều|tối|đêm|khuya))?(?=\s|$|[,.])/i;
    const timeMatch = working.match(timeRegex);
    if (timeMatch) {
      const rawHour = Number(timeMatch[2]);
      const rawMin = Number(timeMatch[4] ?? timeMatch[5] ?? '0');

      if (rawHour >= 0 && rawHour <= 23 && rawMin >= 0 && rawMin <= 59) {
        const periodBefore = normalizePeriod(timeMatch[1]);
        const periodAfter = normalizePeriod(timeMatch[6]);
        const finalPeriod = periodAfter ?? periodBefore ?? detectedPeriod;

        detectedHour = applyPeriodToHour(rawHour, finalPeriod);
        detectedMinute = rawMin;
        working = working.replace(timeMatch[0], ' ');
      }
    }
  }

  // Nếu còn sót từ "lúc" ở đầu hoặc giữa do đã tách ngày/giờ
  working = working.replace(/(?:^|\s)lúc(?=\s|$)/gi, ' ');

  const cleanedTitle = normalizeSpaces(working);
  const timeStr =
    detectedHour !== null ? `${pad2(detectedHour)}:${pad2(detectedMinute)}` : null;

  return {
    title: cleanedTitle || rawInput,
    rawInput,
    date: detectedDate,
    dateLabel: detectedDate
      ? formatFriendlyDateLabel(detectedDate, refDateStr)
      : null,
    time: timeStr,
    timeLabel: timeStr,
  };
}
