import { describe, expect, it } from 'vitest';
import {
  formatLunarShort,
  getNextLunarMonthlyDate,
  getNextLunarYearlyDate,
  lunarToSolar,
  solarToLunar,
} from './lunarCalendar';

describe('lunarCalendar (Âm lịch Việt Nam UTC+7)', () => {
  it('chuyển đúng ngày Tết Nguyên Đán 2025 (29/01/2025 -> 1/1/2025 ÂL)', () => {
    const lunar = solarToLunar(29, 1, 2025);
    expect(lunar).toEqual({ day: 1, month: 1, year: 2025, leap: false });
  });

  it('chuyển đúng ngày Tết Nguyên Đán 2026 (17/02/2026 -> 1/1/2026 ÂL)', () => {
    const lunar = solarToLunar(17, 2, 2026);
    expect(lunar).toEqual({ day: 1, month: 1, year: 2026, leap: false });
  });

  it('chuyển đúng ngày 08/12/2026 -> 30/10/2026 ÂL và 09/12/2026 -> 1/11/2026 ÂL', () => {
    expect(formatLunarShort('2026-12-08')).toBe('30/10');
    expect(formatLunarShort('2026-12-09')).toBe('1/11');
  });

  it('đổi ngược từ Âm lịch sang Dương lịch chính xác', () => {
    expect(lunarToSolar(1, 1, 2026, false)).toEqual([17, 2, 2026]);
    expect(lunarToSolar(15, 8, 2026, false)).toEqual([25, 9, 2026]); // Trung thu 2026
  });

  it('tính đúng ngày lặp hàng tháng ÂL (Mùng 1 tháng 11 -> Mùng 1 tháng 12)', () => {
    const next = getNextLunarMonthlyDate('2026-12-09');
    const lunar = solarToLunar(
      Number(next.slice(8, 10)),
      Number(next.slice(5, 7)),
      Number(next.slice(0, 4))
    );
    expect(lunar.day).toBe(1);
    expect(lunar.month).toBe(12);
  });

  it('tính đúng ngày lặp hàng năm ÂL (Tết 2026 -> Tết 2027 = 06/02/2027)', () => {
    expect(getNextLunarYearlyDate('2026-02-17')).toBe('2027-02-06');
  });
});
