# Hồ sơ Đề xuất Đề tài & Kịch bản Demo Thuyết phục Giảng viên

> **Tên đề tài:** Xây dựng ứng dụng **Nhắc Nè** – Quản lý công việc cá nhân, làm việc nhóm thời gian thực và nhắc nhở báo thức đa nền tảng (PWA + iOS + Android) với chi phí vận hành 0 đồng.  
> **Tác giả:** GiangHọcCode  
> **Link sản phẩm chạy thật:** https://nhac-ne.vercel.app  
> **Mã nguồn:** https://github.com/YangLe0405web/nhac-ne

![Tổng quan giao diện ứng dụng Nhắc Nè](./images/nhac-ne-hero-showcase.jpg)

---

## 1. Bài toán thực tế & Lý do chọn đề tài (Thuyết phục về mặt Nghiệp vụ)

### 1.1. Nỗi đau thực tế của sinh viên và nhóm bạn trẻ
Trong quá trình học đại học và sinh hoạt hằng ngày, sinh viên thường gặp **4 vấn đề thực tế** mà các ứng dụng hiện tại chưa giải quyết trọn vẹn cùng lúc:
1. **Thao tác thêm việc quá rườm rà:** Các app phổ biến (Google Calendar, Notion, Todoist) bắt chọn nhiều bước (tên việc → ngày → giờ → nhắc trước) khiến sinh viên lười ghi chú.
2. **Thông báo đẩy quá nhẹ, dễ bỏ lỡ:** Web app hoặc app ghi chú chỉ kêu 1 tiếng *"ting"* rất nhỏ nên rất dễ trôi deadline nộp bài, quên giờ họp nhóm hay quên dậy sớm đi thi.
3. **Thiếu yếu tố bản địa Việt Nam:** Hầu hết app nước ngoài không hỗ trợ nhập câu tự nhiên tiếng Việt (*"chiều mai 3h gọi mẹ"*, *"mốt 7h chạy bộ"*) và không có **Lịch Âm Việt Nam** (để nhắc ngày rằm, mùng 1, ngày giỗ gia đình).
4. **Lập kế hoạch nhóm rời rạc:** Khi làm đồ án nhóm hoặc rủ bạn bè đi du lịch (vd *Đi Đà Lạt*), mọi người thường phải dùng 3–4 công cụ khác nhau (Zalo chat trôi tin nhắn, Google Sheets phân công, app riêng để nhớ đồ mang theo).

### 1.2. Giải pháp của "Nhắc Nè" – Khác biệt rõ rệt so với đồ án CRUD thông thường
Thay vì chỉ làm một ứng dụng To-do List CRUD đơn giản chạy trên localhost, **Nhắc Nè** là một **sản phẩm hoàn chỉnh đã triển khai thực tế (Production)** giải quyết đồng thời cả 4 bài toán trên:
- **Gõ như nhắn tin (Vietnamese NLP Parser):** Tự viết bộ phân tích ngôn ngữ tự nhiên tiếng Việt có **22 unit test tự động (Vitest)** đạt 100% pass.
- **Báo thức Kèn Quân Đội xuyên màn hình khoá:** Kết hợp Web Push (VAPID) + Native Local Notifications trên bản iOS `.ipa` và Android `.apk`, có màn hình báo thức chuyên biệt (Đã xong / Hoãn 5p–30p / Tắt chuông).
- **Lịch Âm Việt Nam & Thời khoá biểu:** Tích hợp thuật toán Lịch Âm Hồ Ngọc Đức (UTC+7), cho phép lặp việc theo Âm lịch và chuyển đổi sang chế độ xem **Thời khoá biểu theo khung giờ**.
- **Nhóm chung Realtime & Lập kế hoạch đi chơi:** Hỗ trợ mời bạn bè bằng link/mã mời, gợi ý 12+ điểm du lịch nổi tiếng Việt Nam, chia 3 tab *Địa điểm / Công việc / Đồ mang*, đồng bộ tức thì và báo thức chung cho cả nhóm.
- **Kiến trúc chuẩn công nghiệp, chi phí 0 đồng:** Áp dụng Repository Pattern, Optimistic Update, PostgreSQL Trigger, Row Level Security (RLS), Realtime WebSocket, Edge Function + `pg_cron`, CI/CD tự động build `.ipa`/`.apk` bằng GitHub Actions và cập nhật OTA qua Vercel.

![Tính năng nhóm chung Realtime và Thẻ Tổng kết Tuần](./images/nhac-ne-shared-group-demo.jpg)

---

## 2. Minh chứng Triển khai Thực tế (Dữ liệu Người dùng Thật trên Supabase)

Khác với nhiều đồ án chỉ dừng lại ở dữ liệu giả lập (mock data), **Nhắc Nè** đã được đưa lên môi trường Production và **đang có người dùng thật (tác giả và nhóm bạn bè) sử dụng hằng ngày trên cả iPhone, Android và máy tính**.

### Bảng số liệu vận hành thực tế (lấy trực tiếp từ Supabase Dashboard)
> *Ghi chú bảo mật: Trong báo cáo chỉ trình bày số liệu thống kê ẩn danh, tuyệt đối không công khai email hay nội dung riêng tư của người dùng.*

| Chỉ số thực tế | Giá trị / Trạng thái | Cách chứng minh trực tiếp cho giảng viên |
|---|---|---|
| **Domain Production** | `https://nhac-ne.vercel.app` (HTTPS, PWA đạt chuẩn cài đặt) | Mở trực tiếp trên điện thoại của thầy/sinh viên |
| **Người dùng thật (Supabase Auth)** | Đã có tài khoản thật đăng nhập qua Google OAuth | Mở **Supabase Dashboard → Authentication → Users** để thầy xem trực tiếp |
| **Dữ liệu công việc (`tasks`) & Nhóm chung (`shared_lists`)** | Dữ liệu thật phát sinh hằng ngày, đồng bộ Realtime | Mở **Supabase → Table Editor** (che nội dung nhạy cảm) hoặc test tạo việc mới ngay tại lớp |
| **Hệ thống nhắc tự động (`pg_cron` + Edge Function)** | Chạy định kỳ mỗi 1 phút 24/7 | Mở **Supabase → Edge Functions → `send-reminders` → Logs** cho thầy xem lịch sử thực thi thật |
| **Bản cài đặt di động** | Đã build thành công **iOS `.ipa`** (đã test trên iPhone thật iOS 17.5.1) & **Android `.apk`** | Mở **GitHub Actions** + mở trực tiếp app trên điện thoại |
| **Chi phí vận hành** | **0 VNĐ / tháng** | Vercel Free + Supabase Free + GitHub Actions Free |

---

## 3. Điểm mạnh kỹ thuật để ghi điểm tối đa khi bảo vệ đồ án

1. **Bảo mật theo chuẩn Secure-by-Design:**
   - Bật **Row Level Security (RLS)** trên toàn bộ 7 bảng PostgreSQL — chống tấn công IDOR ngay ở tầng database.
   - Dùng `SECURITY DEFINER` cho hàm `join_shared_list` để tránh đệ quy RLS và không làm lộ danh sách nhóm của người khác.
   - Không hardcode bất kỳ secret nào trong mã nguồn; toàn bộ VAPID Private Key & Cron Secret quản lý qua Supabase Secrets.
2. **Xử lý bài toán múi giờ chuẩn quốc tế:**
   - Giao diện hiển thị theo múi giờ người dùng (`Asia/Ho_Chi_Minh`), nhưng PostgreSQL Trigger (`compute_task_remind_at`) tự động quy đổi và lưu `remind_at` dạng **UTC (`timestamptz`)** kết hợp **Partial Index** giúp truy vấn nhắc nhở mỗi phút đạt độ trễ mili-giây.
3. **Kỹ thuật OTA (Over-The-Air) cho Mobile App:**
   - Đóng gói Capacitor trỏ tới Production URL giúp sửa lỗi hoặc thêm tính năng mới trên Web là **cả iPhone (`.ipa`) và Android (`.apk`) tự động cập nhật trong 40 giây** mà không cần cài lại app.
4. **Kiểm thử tự động (Unit Testing):**
   - 22/22 test case Vitest vượt qua hoàn toàn, chứng minh độ tin cậy của bộ phân tích tiếng Việt và thuật toán chuyển đổi Âm lịch.

![Kiến trúc hệ thống Nhắc Nè chi phí 0 đồng](./images/nhac-ne-architecture-infographic.jpg)

---

## 4. Kịch bản Demo 5 phút thuyết phục Giảng viên

| Thời gian | Bước Demo | Thao tác thực hiện trước mặt thầy | Thông điệp nhấn mạnh |
|---|---|---|---|
| **0:00 – 0:45** | **1. Giới thiệu & Sản phẩm thật** | Mở `https://nhac-ne.vercel.app` trên laptop và mở app **Nhắc Nè** trên điện thoại cùng lúc. Cho thầy xem nhanh bảng Users/Logs trên Supabase. | *"Em không làm demo localhost mà đã triển khai hoàn chỉnh 0 đồng, có bạn bè dùng thật hằng ngày."* |
| **0:45 – 1:45** | **2. Thêm việc tiếng Việt + Realtime** | Trên laptop gõ: `mai 8h nộp báo cáo cho thầy` → chỉ vào chip tự nhận ngày/giờ → nhấn Enter → chỉ sang màn hình điện thoại thấy việc nhảy lên ngay lập tức. | *"Tự xây dựng parser tiếng Việt (có 22 unit test) + đồng bộ Realtime qua WebSocket."* |
| **1:45 – 2:45** | **3. Báo thức Kèn Quân Đội khi khoá máy** | Vào **Cài đặt → Gửi thông báo thử** (hoặc hẹn 1 việc sau 1 phút) → **khoá màn hình điện thoại** → đợi 5 giây cho điện thoại reo chuông kèn quân đội → bấm vào hiện giao diện báo thức *Đã xong / Hoãn 10p*. | *"Khắc phục điểm yếu lớn nhất của PWA bằng bản đóng gói Capacitor có chuông báo thức thật."* |
| **2:45 – 3:45** | **4. Thời khoá biểu, Lịch Âm & Nhóm chung** | Mở tab **Tuần → Thời khoá biểu** (chỉ ngày Âm lịch). Sau đó mở tab **Chung** (nhóm *Đi Đà Lạt*), tick 1 món đồ mang theo và cho thầy thấy tên người hoàn thành + gợi ý địa điểm. | *"Giải quyết đúng nhu cầu thực tế của sinh viên Việt Nam, phân quyền chặt bằng PostgreSQL RLS."* |
| **3:45 – 4:30** | **5. Thẻ Tổng kết Tuần & Kiến trúc** | Bấm **Tổng kết tuần** xuất ảnh PNG chia sẻ, mở nhanh sơ đồ kiến trúc `KIEN-TRUC.md` và kết quả `npm test` (22/22 PASS). | *"Đủ cả chiều sâu nghiệp vụ, trải nghiệm người dùng (UI/UX), bảo mật và kiểm thử tự động."* |
| **4:30 – 5:00** | **6. Chốt đề tài** | Xin ý kiến đóng góp của thầy về hướng mở rộng (Widget, AI gợi ý lịch, phát hành App Store). | *"Mong thầy duyệt đề tài để em hoàn thiện báo cáo và phát triển thêm theo góp ý của thầy ạ!"* |
