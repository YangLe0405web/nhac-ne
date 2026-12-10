# Hạn chế Hiện tại & Hướng Phát triển Tương lai

## 1. Hạn chế hiện tại (do ràng buộc chi phí 0 đồng & chính sách hệ điều hành)

1. **Chính sách Web Push trên iOS (Bản Web PWA):**
   - Apple chỉ cho phép Web Push hoạt động trên iOS 16.4+ khi người dùng chủ động thêm web ra **Màn hình chính** từ Safari.
   - Ở chế độ Web PWA, iOS không cho phép đổi nhạc chuông thông báo đẩy (chỉ kêu 1 tiếng *"ting"* mặc định khi khoá màn hình).
   - *Cách hệ thống đã khắc phục:* Đóng gói thêm bản **iOS `.ipa`** và **Android `.apk`** bằng Capacitor 9 (build miễn phí qua GitHub Actions) để phát chuông kèn quân đội ~22s ngay cả khi khoá màn hình.
2. **Chứng chỉ cài `.ipa` miễn phí trên iPhone:**
   - Do chưa mua tài khoản Apple Developer ($99/năm), người dùng iPhone cài file `.ipa` qua AltStore/SideStore/ESign phải ký lại chứng chỉ sau mỗi 7 ngày (hoặc dùng bản Web PWA nếu không cần chuông tuỳ chỉnh).
3. **Giới hạn gói miễn phí của Supabase:**
   - Dự án Supabase Free có thể tự tạm ngủ (pause) nếu hoàn toàn không có truy cập nào trong 7 ngày liên tiếp (tuy nhiên nhờ `pg_cron` chạy đều đặn, dự án luôn được giữ hoạt động).
   - Dung lượng cơ sở dữ liệu tối đa 500 MB và giới hạn băng thông phù hợp cho nhóm 10–500 người dùng; khi mở rộng lên hàng chục nghìn người dùng sẽ cần nâng cấp gói Pro.
4. **Phụ thuộc mạng khi cập nhật OTA trên bản `.ipa`/`.apk`:**
   - Vì app native tải giao diện trực tiếp từ Vercel để đạt tính năng tự cập nhật tức thì, lần mở đầu cần có kết nối Internet (Service Worker sẽ hỗ trợ cache tài nguyên cho các lần mở sau).

---

## 2. Hướng phát triển trong tương lai

1. **Phát hành chính thức lên App Store & Google Play:**
   - Đăng ký tài khoản nhà phát triển để người dùng cài đặt 1 chạm từ kho ứng dụng, mở khoá **Critical Alerts / AlarmKit** (báo thức xuyên chế độ Im lặng trên iOS) và không còn giới hạn chứng chỉ 7 ngày.
2. **Widget màn hình chính & Live Activities (Dynamic Island):**
   - Hiển thị danh sách 3 việc quan trọng nhất trong ngày và thanh tiến độ ngay ngoài màn hình chính điện thoại mà không cần mở app.
3. **Trợ lý AI gợi ý lập lịch thông minh:**
   - Tích hợp mô hình AI nhẹ để tự động phân tích thói quen hoàn thành việc của người dùng, đề xuất khung giờ học/làm hiệu quả nhất và tự động tách một mục tiêu lớn (vd *"Làm đồ án cuối kỳ"*) thành các đầu việc nhỏ theo từng ngày.
4. **Nhập việc bằng Giọng nói tiếng Việt (Voice-to-Task):**
   - Cho phép bấm micro và nói *"Chiều mai 3 giờ nhắc tao nộp báo cáo"* → tự chuyển sang văn bản và đưa qua bộ `vietnameseParser` hiện có.
5. **Đồng bộ hai chiều với Google Calendar & Apple Calendar:**
   - Tự động nhập lịch học/lịch họp từ Google Calendar vào chế độ **Thời khoá biểu** của Nhắc Nè để quản lý tập trung tại một nơi duy nhất.
