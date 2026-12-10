# Kiến trúc Hệ thống – Nhắc Nè

## 1. Tổng quan kiến trúc

**Nhắc Nè** được thiết kế theo mô hình **Serverless + Offline-First Hybrid PWA**, tách biệt rõ tầng giao diện (Client) và tầng dữ liệu (Backend-as-a-Service) thông qua mẫu thiết kế **Repository Pattern** (`TaskRepository`). Nhờ đó, hệ thống vận hành ổn định cho 10–50 người dùng thật với **chi phí 0 đồng/tháng**.

![Sơ đồ kiến trúc hệ thống Nhắc Nè](./images/nhac-ne-architecture-infographic.jpg)

---

## 2. Sơ đồ kiến trúc chi tiết (Mermaid)

```mermaid
flowchart LR
    subgraph Client["📱 Tầng Client (PWA + Capacitor iOS/Android)"]
        UI["React 19 + TypeScript\nTailwind CSS + Framer Motion"]
        Parser["Bộ phân tích tiếng Việt\n& Lịch Âm Hồ Ngọc Đức"]
        Repo["TaskRepository\n(LocalStorage / Supabase)"]
        SW["Service Worker\n(Workbox + Push Handler)"]
        Native["Capacitor LocalNotifications\n(Chuông quân đội 22s)"]
        UI --> Parser
        UI --> Repo
        UI --> Native
    end

    subgraph EdgeHost["☁️ Hosting Miễn phí"]
        Vercel["Vercel CDN\n(https://nhac-ne.vercel.app)\nSPA + OTA Auto-Update"]
    end

    subgraph Supabase["🗄️ Backend Serverless (Supabase Free)"]
        Auth["Supabase Auth\n(Google OAuth + Magic Link)"]
        DB[("PostgreSQL 15\n+ Row Level Security\n+ Triggers")]
        RT["Supabase Realtime\n(WebSocket Sync)"]
        Cron["pg_cron + pg_net\n(Chạy mỗi 1 phút)"]
        EdgeFn["Edge Function\n(send-reminders)"]
        Cron -->|"HTTP POST + x-cron-secret"| EdgeFn
        EdgeFn -->|"Query due tasks & group events"| DB
    end

    subgraph PushNet["🔔 Dịch vụ Thông báo Đẩy"]
        PushSvc["Apple APNs / Google FCM\n(Web Push VAPID)"]
    end

    Client <-->|"Tải giao diện & cập nhật OTA"| Vercel
    Repo <-->|"REST HTTPS + JWT"| Auth
    Repo <-->|"REST HTTPS + JWT"| DB
    Repo <-->|"WebSocket Realtime"| RT
    DB --> RT
    EdgeFn -->|"Mã hoá VAPID Push"| PushSvc
    PushSvc -->|"Đánh thức nền"| SW
    SW -->|"Hiển thị thông báo\n(Xong / Hoãn 10p)"| Client
```

---

## 3. Phân tích các thành phần kiến trúc

### 3.1. Tầng Client (PWA + Capacitor Native Shell)
- **Giao diện người dùng (UI):** Xây dựng bằng React 19 + TypeScript + Tailwind CSS v4 theo triết lý *mobile-first*, hỗ trợ Dark/Light/System mode và vùng an toàn `safe-area-inset` của iPhone.
- **Repository Pattern (`src/repositories/TaskRepository.ts`):** Trừu tượng hoá thao tác đọc/ghi dữ liệu thành 2 cài đặt độc lập:
  - `LocalStorageTaskRepository`: dùng khi chạy chế độ dùng thử (Guest) không cần tài khoản.
  - `SupabaseTaskRepository`: đồng bộ lên đám mây kèm **Optimistic Update** (giao diện phản hồi ngay lập tức, tự rollback/thử lại nếu rớt mạng).
- **Service Worker (`src/sw.ts`):** Sử dụng `vite-plugin-pwa` chế độ `injectManifest` để vừa precache tài nguyên tĩnh (mở nhanh), vừa lắng nghe sự kiện `push` và `notificationclick` (hỗ trợ nút nhanh *Xong* / *Hoãn 10 phút* trên Android).
- **Capacitor Wrapper (`capacitor.config.ts`):** Trỏ `server.url` về `https://nhac-ne.vercel.app` giúp ứng dụng iOS `.ipa` và Android `.apk` **tự động nhận bản cập nhật mới (OTA)** mỗi khi deploy lên Vercel, đồng thời khai thác API native `@capacitor/local-notifications` để phát file âm thanh kèn quân đội (`military-alarm.wav`) ngay cả khi điện thoại khoá màn hình.

### 3.2. Tầng Backend (Supabase Serverless)
- **Xác thực (Auth):** Hỗ trợ đăng nhập 1 chạm bằng **Google OAuth 2.0** và **Email Magic Link** (không lưu mật khẩu thô).
- **Cơ sở dữ liệu (PostgreSQL + RLS):** Lưu trữ toàn bộ dữ liệu theo chuẩn UTC (`timestamptz`). Mọi bảng đều bật **Row Level Security (RLS)** để đảm bảo người dùng chỉ truy cập được dữ liệu của chính mình hoặc của nhóm mình tham gia.
- **Đồng bộ thời gian thực (Realtime):** Bật Postgres Logical Replication cho các bảng `tasks`, `categories`, `shared_lists`, `shared_list_items` để thay đổi trên máy này tự xuất hiện ngay trên máy kia.
- **Nhắc nhở tự động (`pg_cron` + Edge Function `send-reminders`):**
  - `pg_cron` kích hoạt mỗi 1 phút, gọi Edge Function kèm header bí mật `x-cron-secret`.
  - Edge Function quét các công việc cá nhân (`tasks`) và sự kiện nhóm (`shared_lists`) có `remind_at <= now()` và `reminded = false`, gửi Web Push mã hoá VAPID tới tất cả thiết bị đã đăng ký, tự dọn subscription hết hạn (HTTP 404/410) và cập nhật `reminded = true`.

### 3.3. Tính bảo mật (Secure-by-Design)
- **Không hardcode secret:** Toàn bộ `VAPID_PRIVATE_KEY`, `CRON_SECRET`, `SUPABASE_SERVICE_ROLE_KEY` chỉ lưu trong Supabase Secrets; frontend chỉ giữ public key.
- **Kiểm soát truy cập tầng DB (RLS + SECURITY DEFINER):** Chống lỗi IDOR/Broken Access Control ngay tại tầng PostgreSQL; hàm tham gia nhóm `join_shared_list(p_invite_code)` dùng `SECURITY DEFINER` để tìm nhóm theo mã mời mà không để lộ danh sách nhóm của người khác.
- **Phân quyền rõ ràng:** Chỉ chủ nhóm (`owner_id`) mới có quyền xoá nhóm chung; thành viên trong nhóm chỉ được xem và cộng tác trong phạm vi nhóm mình đã tham gia.
