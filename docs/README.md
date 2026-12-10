# Nhắc Nè – Ứng dụng Quản lý Công việc Cá nhân & Nhắc nhở Thông báo Đẩy

> **Tác giả:** GiangHọcCode  
> **Link ứng dụng đang chạy (Production):** https://nhac-ne.vercel.app  
> **Mã nguồn GitHub:** https://github.com/YangLe0405web/nhac-ne  
> **Chi phí vận hành thực tế:** **0 đồng / tháng** (Vercel Free + Supabase Free + GitHub Actions Free)

![Giới thiệu ứng dụng Nhắc Nè](./images/nhac-ne-hero-showcase.jpg)

---

## 1. Giới thiệu tổng quan

**Nhắc Nè** là ứng dụng web tiến bộ (**PWA – Progressive Web App**) kết hợp đóng gói di động (**Capacitor iOS `.ipa` & Android `.apk`**) giúp sinh viên, cá nhân và nhóm bạn (10–50 người) ghi chú công việc cực nhanh bằng tiếng Việt tự nhiên, lập kế hoạch theo ngày/tuần, xem thời khoá biểu, đồng bộ dữ liệu thời gian thực và nhận **nhắc nhở thông báo đẩy kèm báo thức kèn quân đội**.

### Điểm nổi bật của hệ thống
- **Nhập liệu thông minh tiếng Việt (NLP Parser tự xây dựng):** Gõ `"mai 8h đi chợ"`, `"8h30 tối nay họp"`, `"chiều mai 3h gọi mẹ"`, `"thứ 6 nộp bài"`, `"mốt 7h chạy bộ"`, `"15/12 sinh nhật Lan"` → tự động tách ngày/giờ và hiển thị chip xem trước.
- **Lịch ngày, Lịch tuần & Thời khoá biểu:** Chuyển đổi mượt giữa danh sách theo ngày và lưới **Thời khoá biểu theo khung giờ**, tích hợp **Lịch Âm Việt Nam** (thuật toán Hồ Ngọc Đức) và lặp việc theo ngày Âm (mùng 1, rằm, ngày giỗ).
- **Thông báo đẩy & Báo thức Kèn Quân Đội:** Hỗ trợ Web Push (VAPID) qua Supabase Edge Function + `pg_cron` chạy mỗi phút, đồng thời tích hợp Native Local Notifications trên bản `.ipa`/`.apk` để **reo chuông kèn quân đội (~22s) ngay cả khi khoá màn hình**.
- **Nhóm chung & Lập kế hoạch đi chơi Realtime:** Tạo nhóm việc hoặc nhóm *"Đi chơi"* (gợi ý địa điểm nổi tiếng Việt Nam, đếm ngược ngày đi, chia tab Địa điểm / Công việc / Đồ mang, mời bạn bè bằng link hoặc mã mời, báo thức chung cho cả nhóm).
- **Tạo động lực cá nhân:** Chuỗi ngày liên tiếp (**Streak 🔥**), nhắc lên kế hoạch tuần mới lúc 20:00 Chủ nhật, và xuất **Thẻ Tổng kết Tuần dạng ảnh PNG** để chia sẻ.
- **Tự động cập nhật OTA:** Cả bản Web PWA, iOS `.ipa` và Android `.apk` đều tải giao diện mới nhất từ Vercel, cập nhật tính năng mới không cần cài lại app.

---

## 2. Công nghệ sử dụng

| Tầng | Công nghệ | Vai trò |
|---|---|---|
| **Frontend** | Vite 6, React 19, TypeScript, Tailwind CSS v4 | Giao diện mobile-first, Dark/Light/System mode |
| **Chuyển động & Icon** | Framer Motion, Lucide React | Vuốt phải đánh dấu xong, vuốt trái xoá, bottom sheet |
| **PWA & Mobile** | `vite-plugin-pwa` (Workbox `injectManifest`), Capacitor 9 | Cài lên màn hình chính, đóng gói `.ipa` & `.apk` |
| **Xử lý ngày tháng** | `date-fns` (locale `vi`), Hồ Ngọc Đức Lunar Algorithm | Lịch dương, lịch âm Việt Nam, lặp việc |
| **Backend Serverless** | Supabase (Auth, PostgreSQL, RLS, Realtime, Edge Functions, `pg_cron`) | Xác thực Google/Email, bảo mật dữ liệu, đồng bộ tức thì, cron nhắc nhở |
| **Thông báo đẩy** | Web Push API (VAPID), `@capacitor/local-notifications` | Push Web đa nền tảng & chuông báo thức native |
| **Kiểm thử & CI/CD** | Vitest (22 unit tests), GitHub Actions, Vercel | Kiểm thử tự động, build `.ipa`/`.apk` miễn phí, deploy tự động |

---

## 3. Hướng dẫn chạy trên máy cá nhân (Local)

### Yêu cầu môi trường
- Node.js >= 20 (khuyến nghị Node 24 nếu build Capacitor)
- Tài khoản Supabase (gói miễn phí)

### Các bước chạy
```bash
# 1. Clone mã nguồn
git clone https://github.com/YangLe0405web/nhac-ne.git
cd nhac-ne

# 2. Cài đặt thư viện
npm install

# 3. Tạo file biến môi trường .env.local (KHÔNG commit lên Git)
# VITE_SUPABASE_URL=https://<project-ref>.supabase.co
# VITE_SUPABASE_ANON_KEY=<supabase-publishable-key>
# VITE_VAPID_PUBLIC_KEY=<vapid-public-key>

# 4. Chạy ứng dụng ở chế độ phát triển (mở được từ điện thoại qua mạng LAN)
npm run dev

# 5. Chạy toàn bộ 22 unit test (Vitest)
npm test
```

---

## 4. Hướng dẫn Deploy & Cập nhật (Chi phí 0 đồng)

### Deploy Backend (Supabase)
1. Chạy lần lượt các file SQL trong thư mục `supabase/migrations/` (`001` → `007`) tại **Supabase Dashboard → SQL Editor**.
2. Cấu hình secrets cho Edge Function `send-reminders`:
   ```bash
   npx supabase secrets set VAPID_PUBLIC_KEY="..." VAPID_PRIVATE_KEY="..." VAPID_SUBJECT="mailto:you@example.com" CRON_SECRET="..."
   npx supabase functions deploy send-reminders --no-verify-jwt
   ```
3. Bật Google OAuth và thêm `https://<domain-vercel>.app` vào **Authentication → URL Configuration → Redirect URLs**.

### Deploy Frontend (Vercel)
1. Kết nối repo GitHub `nhac-ne` vào **Vercel** (Framework Preset: Vite).
2. Khai báo 3 biến môi trường: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`, `VITE_VAPID_PUBLIC_KEY`.
3. Mỗi khi chạy `git push origin main`, Vercel tự động build và deploy trong ~35 giây.

### Build bản cài đặt di động (`.ipa` & `.apk`)
- Vào **GitHub → Actions** → chọn **Build iOS IPA (Nhắc Nè)** hoặc **Build Android APK (Nhắc Nè)** → bấm **Run workflow** → tải file cài đặt trong mục **Artifacts**.

---

## 5. Danh mục tài liệu đồ án (`/docs`)

| Tài liệu | Nội dung chính |
|---|---|
| [DE-XUAT-DE-TAI-VA-DEMO.md](./DE-XUAT-DE-TAI-VA-DEMO.md) | Tài liệu thuyết phục giảng viên, nghiệp vụ thực tế, số liệu Supabase & kịch bản demo 5 phút |
| [HUONG-DAN-CAI-DAT.md](./HUONG-DAN-CAI-DAT.md) | Hướng dẫn ngắn gọn gửi bạn bè cài đặt trên iPhone và Android |
| [KIEN-TRUC.md](./KIEN-TRUC.md) | Sơ đồ kiến trúc tổng thể hệ thống (Mermaid + Infographic) |
| [CO-SO-DU-LIEU.md](./CO-SO-DU-LIEU.md) | Sơ đồ ERD, mô tả chi tiết 7 bảng dữ liệu, Trigger & chính sách bảo mật RLS |
| [LUONG-HOAT-DONG.md](./LUONG-HOAT-DONG.md) | 3 sơ đồ tuần tự (Thêm việc, Đồng bộ Realtime, Gửi nhắc nhở) |
| [KIEM-THU.md](./KIEM-THU.md) | Bảng Test Case kiểm thử chức năng + kết quả 22 Unit Test tự động |
| [HAN-CHE-VA-HUONG-PHAT-TRIEN.md](./HAN-CHE-VA-HUONG-PHAT-TRIEN.md) | Phân tích hạn chế hiện tại và lộ trình phát triển tương lai |
