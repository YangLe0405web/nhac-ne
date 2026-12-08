/**
 * Chuyển đổi Dương lịch <-> Âm lịch Việt Nam (múi giờ UTC+7 / Asia/Ho_Chi_Minh).
 * Dựa theo thuật toán thiên văn chuẩn của tác giả Hồ Ngọc Đức.
 */

export interface LunarDate {
  day: number;
  month: number;
  year: number;
  leap: boolean;
}

const PI = Math.PI;
const VN_TIMEZONE = 7;

function intFloor(d: number): number {
  return Math.floor(d);
}

/** Đổi ngày dương (dd, mm, yy) sang số ngày Julius (Julian Day Number) */
export function jdFromDate(dd: number, mm: number, yy: number): number {
  const a = intFloor((14 - mm) / 12);
  const y = yy + 4800 - a;
  const m = mm + 12 * a - 3;
  let jd =
    dd +
    intFloor((153 * m + 2) / 5) +
    365 * y +
    intFloor(y / 4) -
    intFloor(y / 100) +
    intFloor(y / 400) -
    32045;
  if (jd < 2299161) {
    jd =
      dd +
      intFloor((153 * m + 2) / 5) +
      365 * y +
      intFloor(y / 4) -
      32083;
  }
  return jd;
}

/** Đổi Julian Day Number về ngày dương [day, month, year] */
export function jdToDate(jd: number): [number, number, number] {
  let a: number;
  let b: number;
  let c: number;
  if (jd > 2299160) {
    a = jd + 32044;
    b = intFloor((4 * a + 3) / 146097);
    c = a - intFloor((b * 146097) / 4);
  } else {
    b = 0;
    c = jd + 32082;
  }
  const d = intFloor((4 * c + 3) / 1461);
  const e = c - intFloor((1461 * d) / 4);
  const m = intFloor((5 * e + 2) / 153);
  const day = e - intFloor((153 * m + 2) / 5) + 1;
  const month = m + 3 - 12 * intFloor(m / 10);
  const year = b * 100 + d - 4800 + intFloor(m / 10);
  return [day, month, year];
}

/** Tính ngày Sóc (New Moon) thứ k kể từ 1/1/1900 */
function getNewMoonDay(k: number, timeZone: number): number {
  const T = k / 1236.85;
  const T2 = T * T;
  const T3 = T2 * T;
  const dr = PI / 180;
  let Jd1 =
    2415020.75933 + 29.53058868 * k + 0.0001178 * T2 - 0.000000155 * T3;
  Jd1 += 0.00033 * Math.sin((166.56 + 132.87 * T - 0.009173 * T2) * dr);
  const M = 359.2242 + 29.10535608 * k - 0.0000333 * T2 - 0.00000347 * T3;
  const Mpr = 306.0253 + 385.81691806 * k + 0.0107306 * T2 + 0.00001236 * T3;
  const F = 21.2964 + 390.67050646 * k - 0.0016528 * T2 - 0.00000239 * T3;
  let C1 =
    (0.1734 - 0.000393 * T) * Math.sin(M * dr) +
    0.0021 * Math.sin(2 * dr * M);
  C1 = C1 - 0.4068 * Math.sin(Mpr * dr) + 0.0161 * Math.sin(dr * 2 * Mpr);
  C1 -= 0.0004 * Math.sin(dr * 3 * Mpr);
  C1 = C1 + 0.0104 * Math.sin(dr * 2 * F) - 0.0051 * Math.sin(dr * (M + Mpr));
  C1 =
    C1 -
    0.0074 * Math.sin(dr * (M - Mpr)) +
    0.0004 * Math.sin(dr * (2 * F + M));
  C1 =
    C1 -
    0.0004 * Math.sin(dr * (2 * F - M)) -
    0.0006 * Math.sin(dr * (2 * F + Mpr));
  C1 =
    C1 +
    0.001 * Math.sin(dr * (2 * F - Mpr)) +
    0.0005 * Math.sin(dr * (2 * Mpr + M));
  let deltat: number;
  if (T < -11) {
    deltat =
      0.001 +
      0.000839 * T +
      0.0002261 * T2 -
      0.00000845 * T3 -
      0.000000081 * T * T3;
  } else {
    deltat = -0.000278 + 0.000265 * T + 0.000262 * T2;
  }
  const JdNew = Jd1 + C1 - deltat;
  return intFloor(JdNew + 0.5 + timeZone / 24);
}

/** Tính kinh độ Mặt Trời để xác định Trung Khí */
function getSunLongitude(jdn: number, timeZone: number): number {
  const T = (jdn - 2451545.5 - timeZone / 24) / 36525;
  const T2 = T * T;
  const dr = PI / 180;
  const M = 357.5291 + 35999.0503 * T - 0.0001559 * T2 - 0.00000048 * T * T2;
  const L0 = 280.46645 + 36000.76983 * T + 0.0003032 * T2;
  let DL = (1.9146 - 0.004817 * T - 0.000014 * T2) * Math.sin(dr * M);
  DL +=
    (0.019993 - 0.000101 * T) * Math.sin(dr * 2 * M) +
    0.00029 * Math.sin(dr * 3 * M);
  let L = (L0 + DL) * dr;
  L = L - PI * 2 * intFloor(L / (PI * 2));
  return intFloor((L / PI) * 6);
}

function getLunarMonth11(yy: number, timeZone: number): number {
  const off = jdFromDate(31, 12, yy) - 2415021;
  const k = intFloor(off / 29.530588853);
  let nm = getNewMoonDay(k, timeZone);
  const sunLong = getSunLongitude(nm, timeZone);
  if (sunLong >= 9) {
    nm = getNewMoonDay(k - 1, timeZone);
  }
  return nm;
}

function getLeapMonthOffset(a11: number, timeZone: number): number {
  const k = intFloor((a11 - 2415021.076998695) / 29.530588853 + 0.5);
  let last = 0;
  let i = 1;
  let arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  do {
    last = arc;
    i += 1;
    arc = getSunLongitude(getNewMoonDay(k + i, timeZone), timeZone);
  } while (arc !== last && i < 14);
  return i - 1;
}

/** Đổi Dương lịch (dd, mm, yy) sang Âm lịch Việt Nam (UTC+7) */
export function solarToLunar(
  dd: number,
  mm: number,
  yy: number,
  timeZone: number = VN_TIMEZONE
): LunarDate {
  const dayNumber = jdFromDate(dd, mm, yy);
  const k = intFloor((dayNumber - 2415021.076998695) / 29.530588853);
  let monthStart = getNewMoonDay(k + 1, timeZone);
  if (monthStart > dayNumber) {
    monthStart = getNewMoonDay(k, timeZone);
  }

  let a11 = getLunarMonth11(yy, timeZone);
  let b11 = a11;
  let lunarYear: number;
  if (a11 >= monthStart) {
    lunarYear = yy;
    a11 = getLunarMonth11(yy - 1, timeZone);
  } else {
    lunarYear = yy + 1;
    b11 = getLunarMonth11(yy + 1, timeZone);
  }

  const lunarDay = dayNumber - monthStart + 1;
  const diff = intFloor((monthStart - a11) / 29);
  let lunarLeap = false;
  let lunarMonth = diff + 11;

  if (b11 - a11 > 365) {
    const leapMonthDiff = getLeapMonthOffset(a11, timeZone);
    if (diff >= leapMonthDiff) {
      lunarMonth = diff + 10;
      if (diff === leapMonthDiff) {
        lunarLeap = true;
      }
    }
  }

  if (lunarMonth > 12) lunarMonth -= 12;
  if (lunarMonth >= 11 && diff < 4) lunarYear -= 1;

  return {
    day: lunarDay,
    month: lunarMonth,
    year: lunarYear,
    leap: lunarLeap,
  };
}

/** Đổi Âm lịch sang Dương lịch [day, month, year] */
export function lunarToSolar(
  lunarDay: number,
  lunarMonth: number,
  lunarYear: number,
  lunarLeap = false,
  timeZone: number = VN_TIMEZONE
): [number, number, number] {
  let a11: number;
  let b11: number;
  if (lunarMonth < 11) {
    a11 = getLunarMonth11(lunarYear - 1, timeZone);
    b11 = getLunarMonth11(lunarYear, timeZone);
  } else {
    a11 = getLunarMonth11(lunarYear, timeZone);
    b11 = getLunarMonth11(lunarYear + 1, timeZone);
  }

  let off = lunarMonth - 11;
  if (off < 0) off += 12;

  if (b11 - a11 > 365) {
    const leapOff = getLeapMonthOffset(a11, timeZone);
    let leapMonth = leapOff - 2;
    if (leapMonth < 0) leapMonth += 12;
    if (lunarLeap && lunarMonth !== leapMonth) {
      // Nếu năm đó không có tháng nhuận tương ứng -> fallback tháng thường
    } else if (lunarLeap || off >= leapOff) {
      off += 1;
    }
  }

  const k = intFloor(0.5 + (a11 - 2415021.076998695) / 29.530588853);
  const monthStart = getNewMoonDay(k + off, timeZone);
  return jdToDate(monthStart + lunarDay - 1);
}

function pad2(n: number): string {
  return String(n).padStart(2, '0');
}

/** Đổi chuỗi YYYY-MM-DD sang LunarDate */
export function getLunarFromDateString(dateStr: string): LunarDate {
  const [yy, mm, dd] = dateStr.split('-').map(Number);
  return solarToLunar(dd, mm, yy);
}

/** Format ngắn gọn cho UI: "30/10", "1/11", hoặc "15/6N" nếu tháng nhuận */
export function formatLunarShort(dateStr: string): string {
  const l = getLunarFromDateString(dateStr);
  return `${l.day}/${l.month}${l.leap ? 'N' : ''}`;
}

/** Format đầy đủ: "Âm lịch: 30/10" (hoặc thêm " (Mùng 1)" / " (Rằm)") */
export function formatLunarCaption(dateStr: string): string {
  const l = getLunarFromDateString(dateStr);
  const suffix =
    l.day === 1 ? ' · Mùng 1' : l.day === 15 ? ' · Rằm' : '';
  return `Âm lịch: ${l.day}/${l.month}${l.leap ? ' nhuận' : ''}${suffix}`;
}

/** Tính ngày dương (YYYY-MM-DD) cho lần lặp tiếp theo theo tháng Âm lịch (vd Rằm, Mùng 1) */
export function getNextLunarMonthlyDate(dateStr: string): string {
  const cur = getLunarFromDateString(dateStr);
  let nextMonth = cur.month + 1;
  let nextYear = cur.year;
  if (nextMonth > 12) {
    nextMonth = 1;
    nextYear += 1;
  }

  // Tháng âm chỉ có 29 hoặc 30 ngày: nếu ngày gốc là 30 mà tháng sau thiếu -> lấy 29
  const [d, m, y] = lunarToSolar(cur.day, nextMonth, nextYear, false);
  const verify = solarToLunar(d, m, y);
  if (verify.month !== nextMonth) {
    const [d2, m2, y2] = lunarToSolar(29, nextMonth, nextYear, false);
    return `${y2}-${pad2(m2)}-${pad2(d2)}`;
  }
  return `${y}-${pad2(m)}-${pad2(d)}`;
}

/** Tính ngày dương (YYYY-MM-DD) cho lần lặp tiếp theo theo năm Âm lịch (vd Giỗ, Tết) */
export function getNextLunarYearlyDate(dateStr: string): string {
  const cur = getLunarFromDateString(dateStr);
  const nextYear = cur.year + 1;
  const [d, m, y] = lunarToSolar(cur.day, cur.month, nextYear, false);
  const verify = solarToLunar(d, m, y);
  if (verify.month !== cur.month) {
    const [d2, m2, y2] = lunarToSolar(29, cur.month, nextYear, false);
    return `${y2}-${pad2(m2)}-${pad2(d2)}`;
  }
  return `${y}-${pad2(m)}-${pad2(d)}`;
}
