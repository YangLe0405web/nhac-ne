import { describe, expect, it } from 'vitest';
import { getNextRepeatDate } from './repeatUtils';

describe('getNextRepeatDate', () => {
  it('trả về null nếu repeat = none', () => {
    expect(getNextRepeatDate('2026-12-08', 'none')).toBeNull();
  });

  it('cộng 1 ngày với daily', () => {
    expect(getNextRepeatDate('2026-12-08', 'daily')).toBe('2026-12-09');
  });

  it('cộng 7 ngày với weekly', () => {
    expect(getNextRepeatDate('2026-12-08', 'weekly')).toBe('2026-12-15');
  });

  it('bỏ qua cuối tuần với weekdays (Thứ 6 -> Thứ 2)', () => {
    // 2026-12-11 là Thứ Sáu
    expect(getNextRepeatDate('2026-12-11', 'weekdays')).toBe('2026-12-14');
    // 2026-12-12 là Thứ Bảy -> Thứ Hai
    expect(getNextRepeatDate('2026-12-12', 'weekdays')).toBe('2026-12-14');
    // 2026-12-13 là Chủ Nhật -> Thứ Hai
    expect(getNextRepeatDate('2026-12-13', 'weekdays')).toBe('2026-12-14');
    // 2026-12-08 là Thứ Ba -> Thứ Tư
    expect(getNextRepeatDate('2026-12-08', 'weekdays')).toBe('2026-12-09');
  });
});
