# Báo cáo Kiểm thử Hệ thống – Nhắc Nè

## 1. Kết quả Kiểm thử Đơn vị Tự động (Vitest Unit Tests)

Hệ thống tích hợp **22 bài test tự động** bằng Vitest (`npm test`) kiểm tra các thuật toán lõi (bộ phân tích tiếng Việt, thuật toán Lịch Âm Việt Nam Hồ Ngọc Đức, sắp xếp công việc, và tính ngày lặp lại).

```text
> nhac-ne@0.1.0 test
> vitest run

 ✓ src/lib/taskSorting.test.ts (1 test)
 ✓ src/lib/lunarCalendar.test.ts (6 tests)
 ✓ src/lib/vietnameseParser.test.ts (11 tests)
 ✓ src/lib/repeatUtils.test.ts (4 tests)

 Test Files  4 passed (4)
      Tests  22 passed (22)
```

---

## 2. Bảng Test Case Kiểm thử Chức năng (Manual & E2E)

| Mã TC | Chức năng | Các bước thực hiện | Kết quả mong đợi | Kết quả thực tế | Trạng thái |
|---|---|---|---|---|---|
| **TC-01** | Thêm việc nhanh tiếng Việt | 1. Nhập `"mai 8h đi chợ"` vào ô thêm nhanh.<br>2. Kiểm tra chip xem trước.<br>3. Nhấn Enter. | Chip hiện *Ngày mai · 08:00*; sau khi Enter việc được thêm vào ngày mai lúc 08:00. | Đúng như mong đợi | **PASS** |
| **TC-02** | Xoá chip ngày/giờ tự nhận | 1. Nhập `"8h30 tối nay họp"`.<br>2. Bấm vào chip xem trước để bỏ.<br>3. Nhấn Enter. | Giữ nguyên tiêu đề gốc, lưu vào ngày đang xem mà không gán giờ. | Đúng như mong đợi | **PASS** |
| **TC-03** | Vuốt phải đánh dấu xong & Vuốt trái xoá | 1. Vuốt phải một thẻ việc.<br>2. Vuốt trái thẻ việc khác → bấm **Hoàn tác** trong 5s. | Thẻ 1 mờ đi, gạch ngang, chuyển xuống cuối; Thẻ 2 bị xoá và khôi phục lại được khi bấm Hoàn tác. | Đúng như mong đợi | **PASS** |
| **TC-04** | Xem Tuần & Thời khoá biểu | 1. Chuyển sang tab **Tuần**.<br>2. Bấm chuyển đổi **Danh sách ↔ Thời khoá biểu**.<br>3. Chạm vào ô giờ trống. | Hiển thị lưới thời khoá biểu 7 ngày kèm ngày Âm; chạm ô trống tạo nhanh việc đúng giờ đó. | Đúng như mong đợi | **PASS** |
| **TC-05** | Đăng nhập Google & Đồng bộ Realtime | 1. Đăng nhập Google trên iPhone và trên Laptop cùng tài khoản.<br>2. Thêm việc trên Laptop. | Việc mới xuất hiện ngay trên iPhone sau < 1 giây mà không cần tải lại. | Đúng như mong đợi | **PASS** |
| **TC-06** | Chuyển dữ liệu LocalStorage lên đám mây | 1. Tạo việc ở chế độ dùng thử (Guest).<br>2. Đăng nhập tài khoản Google. | Hiện hộp thoại hỏi chuyển dữ liệu từ máy lên tài khoản; bấm đồng ý thì toàn bộ việc được giữ nguyên. | Đúng như mong đợi | **PASS** |
| **TC-07** | Việc lặp lại (Dương lịch & Âm lịch) | 1. Tạo việc lặp **Mỗi ngày** hoặc **Hàng tháng Âm lịch (Rằm)**.<br>2. Đánh dấu hoàn thành. | Tự động sinh công việc mới cho kỳ kế tiếp đúng ngày Dương/Âm tương ứng. | Đúng như mong đợi | **PASS** |
| **TC-08** | Thông báo đẩy Web Push (VAPID) | 1. Vào **Cài đặt** → bật Thông báo.<br>2. Bấm **Gửi thông báo thử**. | Edge Function trả 200 OK; điện thoại/máy tính nhận được thông báo đẩy. | Đúng như mong đợi | **PASS** |
| **TC-09** | Báo thức Kèn Quân Đội khi khoá màn hình (`.ipa`/`.apk`) | 1. Cài bản `.ipa` (iOS 17.5.1) hoặc `.apk`.<br>2. Đặt việc nhắc sau 2 phút → khoá màn hình.<br>3. Đến giờ bấm vào thông báo → bấm **Tắt chuông**. | Điện thoại reo chuông kèn quân đội khi khoá màn hình; bấm vào hiện giao diện báo thức đẹp; tắt chuông không bị reo lặp lại. | Đúng như mong đợi | **PASS** |
| **TC-10** | Nhóm chung & Bảo mật RLS | 1. User A tạo nhóm *"Đi Đà Lạt"*, chọn địa điểm, bật nhắc nhở nhóm.<br>2. User B nhập mã mời/link mời.<br>3. User C (không có mã) gọi API đọc nhóm A. | User B vào nhóm, thấy sự kiện trên lịch và tick đồ mang realtime; User C bị PostgreSQL RLS chặn trả về rỗng. | Đúng như mong đợi | **PASS** |
| **TC-11** | Xuất Thẻ Tổng kết Tuần (PNG) | 1. Vào tab **Tuần** → bấm nút **Tổng kết**.<br>2. Bấm **Tải ảnh PNG**. | Tạo ảnh độ phân giải cao ghi số việc đã xong, chuỗi Streak 🔥 và tỷ lệ từng nhóm màu. | Đúng như mong đợi | **PASS** |
| **TC-12** | Tự động cập nhật OTA không cần cài lại app | 1. Sửa giao diện (vd thêm bản quyền GiangHọcCode) và `git push`.<br>2. Mở lại app `.ipa` trên iPhone sau 40 giây. | Giao diện mới tự hiển thị trên `.ipa` mà không cần build hay cài lại file cài đặt. | Đúng như mong đợi | **PASS** |
