import { describe, expect, it } from 'vitest';
import { parseVietnameseTask } from './vietnameseParser';

// Thứ Ba, 08/12/2026 (JS getDay() = 2)
const REF_DATE = '2026-12-08';

describe('parseVietnameseTask', () => {
  it('hiểu "mai 8h đi chợ" -> ngày mai 08:00', () => {
    const res = parseVietnameseTask('mai 8h đi chợ', { referenceDate: REF_DATE });
    expect(res.date).toBe('2026-12-09');
    expect(res.time).toBe('08:00');
    expect(res.title).toBe('đi chợ');
  });

  it('hiểu "8h30 tối nay họp" -> hôm nay 20:30', () => {
    const res = parseVietnameseTask('8h30 tối nay họp', { referenceDate: REF_DATE });
    expect(res.date).toBe('2026-12-08');
    expect(res.time).toBe('20:30');
    expect(res.title).toBe('họp');
  });

  it('hiểu "chiều mai 3h gọi mẹ" -> ngày mai 15:00', () => {
    const res = parseVietnameseTask('chiều mai 3h gọi mẹ', { referenceDate: REF_DATE });
    expect(res.date).toBe('2026-12-09');
    expect(res.time).toBe('15:00');
    expect(res.title).toBe('gọi mẹ');
  });

  it('hiểu "thứ 6 nộp bài" -> thứ Sáu gần nhất (11/12/2026)', () => {
    const res = parseVietnameseTask('thứ 6 nộp bài', { referenceDate: REF_DATE });
    expect(res.date).toBe('2026-12-11');
    expect(res.time).toBeNull();
    expect(res.title).toBe('nộp bài');
  });

  it('hiểu "15/12 sinh nhật Lan" -> ngày 15/12/2026', () => {
    const res = parseVietnameseTask('15/12 sinh nhật Lan', { referenceDate: REF_DATE });
    expect(res.date).toBe('2026-12-15');
    expect(res.time).toBeNull();
    expect(res.title).toBe('sinh nhật Lan');
  });

  it('hiểu "mốt 7h chạy bộ" -> ngày kia 07:00', () => {
    const res = parseVietnameseTask('mốt 7h chạy bộ', { referenceDate: REF_DATE });
    expect(res.date).toBe('2026-12-10');
    expect(res.time).toBe('07:00');
    expect(res.title).toBe('chạy bộ');
  });

  it('hiểu định dạng giờ 24h và dấu hai chấm (14:30)', () => {
    const res = parseVietnameseTask('hôm nay 14:30 gặp giảng viên', {
      referenceDate: REF_DATE,
    });
    expect(res.date).toBe('2026-12-08');
    expect(res.time).toBe('14:30');
    expect(res.title).toBe('gặp giảng viên');
  });

  it('hiểu chủ nhật và thứ bằng chữ', () => {
    const cn = parseVietnameseTask('chủ nhật 9h đi cà phê', {
      referenceDate: REF_DATE,
    });
    expect(cn.date).toBe('2026-12-13');
    expect(cn.time).toBe('09:00');
    expect(cn.title).toBe('đi cà phê');

    const t2 = parseVietnameseTask('thứ hai học tiếng Anh', {
      referenceDate: REF_DATE,
    });
    expect(t2.date).toBe('2026-12-14');
    expect(t2.title).toBe('học tiếng Anh');
  });

  it('tự chuyển sang năm sau nếu ngày DD/MM đã qua trong năm hiện tại', () => {
    const res = parseVietnameseTask('05/01 đóng học phí', {
      referenceDate: REF_DATE,
    });
    expect(res.date).toBe('2027-01-05');
    expect(res.title).toBe('đóng học phí');
  });

  it('hỗ trợ bỏ qua ngày hoặc giờ khi người dùng bấm xoá chip', () => {
    const res = parseVietnameseTask('mai 8h đi chợ', {
      referenceDate: REF_DATE,
      ignoreDate: true,
    });
    expect(res.date).toBeNull();
    expect(res.time).toBe('08:00');
  });

  it('giữ nguyên tiêu đề khi không có ngày giờ', () => {
    const res = parseVietnameseTask('Mua sữa tươi', { referenceDate: REF_DATE });
    expect(res.date).toBeNull();
    expect(res.time).toBeNull();
    expect(res.title).toBe('Mua sữa tươi');
  });
});
