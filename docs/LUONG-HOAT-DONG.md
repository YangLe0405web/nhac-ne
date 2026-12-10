# Luồng Hoạt động Hệ thống – Nhắc Nè

Tài liệu mô tả **3 luồng nghiệp vụ cốt lõi** của ứng dụng Nhắc Nè bằng sơ đồ tuần tự (Sequence Diagram).

---

## 1. Luồng Thêm việc nhanh (Vietnamese NLP Parser + Optimistic Update)

Người dùng gõ tự nhiên bằng tiếng Việt (ví dụ: `"mai 8h đi chợ"`), ứng dụng tách ngày/giờ tức thì tại client, cập nhật giao diện ngay lập tức (**Optimistic Update**) và đồng bộ ngầm lên PostgreSQL để trigger tự tính `remind_at` (UTC) + đặt lịch chuông báo thức native.

```mermaid
sequenceDiagram
    actor User as 👤 Người dùng
    participant UI as 📱 QuickAddBar (React)
    participant Parser as 🧠 vietnameseParser.ts
    participant Hook as ⚡ useTasks (Optimistic)
    participant DB as 🗄️ Supabase PostgreSQL
    participant Native as 🔔 Capacitor Local Alarm

    User->>UI: Gõ "mai 8h đi chợ"
    UI->>Parser: parseVietnameseTask("mai 8h đi chợ")
    Parser-->>UI: { title: "Đi chợ", date: "ngày mai", time: "08:00" }
    UI-->>User: Hiện chip xem trước [Ngày mai · 08:00]
    User->>UI: Nhấn Enter (Lưu)
    UI->>Hook: addTask(payload)
    Hook-->>UI: Hiển thị thẻ việc NGAY LẬP TỨC (Optimistic)
    Hook->>DB: INSERT INTO tasks (date, time, remind_offset_min)
    DB->>DB: Trigger compute_task_remind_at() -> tính remind_at (UTC)
    DB-->>Hook: Trả về bản ghi đã lưu (kèm UUID thật)
    Hook->>Native: syncNativeMilitaryAlarms() -> đặt lịch chuông quân đội
```

---

## 2. Luồng Đồng bộ Thời gian thực (Supabase Realtime – Đa thiết bị & Nhóm chung)

Khi người dùng (hoặc bạn bè trong cùng nhóm *"Đi Đà Lạt"*) thêm hoặc đánh dấu hoàn thành một công việc trên Thiết bị A, Thiết bị B tự động cập nhật trong tích tắc mà không cần tải lại trang.

```mermaid
sequenceDiagram
    actor UserA as 👤 Bạn A (iPhone)
    participant AppA as 📱 Nhắc Nè (Máy A)
    participant DB as 🗄️ PostgreSQL + RLS
    participant RT as 📡 Supabase Realtime
    participant AppB as 💻 Nhắc Nè (Máy B)
    actor UserB as 👤 Bạn B (Android/Web)

    AppB->>RT: Subscribe kênh postgres_changes (tasks / shared_list_items)
    UserA->>AppA: Vuốt phải đánh dấu "Xong" (hoặc tick mục trong nhóm)
    AppA->>DB: UPDATE done = true, done_by_name = "Giang"
    DB->>DB: Kiểm tra RLS (user_id / is_shared_list_member)
    DB-->>AppA: 200 OK
    DB->>RT: Phát sự kiện WAL Change (UPDATE)
    RT-->>AppB: Đẩy payload realtime qua WebSocket
    AppB->>AppB: Cập nhật state React & thanh tiến độ
    AppB-->>UserB: Hiển thị ngay "✓ Giang đã xong"
```

---

## 3. Luồng Gửi Nhắc nhở Thông báo Đẩy & Báo thức Kèn Quân Đội

Hệ thống kết hợp **2 lớp nhắc nhở** để đảm bảo không bỏ lỡ việc trên mọi thiết bị:
- **Lớp Server (Web Push VAPID):** `pg_cron` quét mỗi phút → gọi Edge Function `send-reminders` → gửi push tới mọi thiết bị đã đăng ký.
- **Lớp Native (`.ipa` / `.apk`):** `LocalNotifications` đã được đồng bộ sẵn lịch sẽ tự phát chuông kèn quân đội ~22s ngay cả khi khoá màn hình hoặc mất mạng.

```mermaid
sequenceDiagram
    participant Cron as ⏰ pg_cron (Mỗi 1 phút)
    participant Edge as ⚡ Edge Function (send-reminders)
    participant DB as 🗄️ PostgreSQL
    participant Push as 🌐 APNs / FCM (VAPID)
    participant SW as ⚙️ Service Worker (Điện thoại)
    actor User as 👤 Người dùng

    Cron->>Edge: HTTP POST { mode: "cron" } + x-cron-secret
    Edge->>Edge: Xác thực CRON_SECRET
    Edge->>DB: SELECT tasks & shared_lists WHERE remind_at <= now() AND reminded = false
    DB-->>Edge: Danh sách việc & sự kiện nhóm đến giờ
    loop Cho từng thiết bị trong push_subscriptions
        Edge->>Push: Gửi Web Push mã hoá VAPID
        alt Thiết bị hợp lệ (201)
            Push->>SW: Đánh thức nền & chuyển payload
            SW-->>User: Hiện thông báo (Tên việc, Giờ, nút Xong / Hoãn 10p)
        else Subscription hết hạn (404 / 410)
            Edge->>DB: DELETE FROM push_subscriptions (tự dọn rác)
        end
    end
    Edge->>DB: UPDATE reminded = true
    User->>SW: Bấm vào thông báo
    SW->>User: Mở màn hình Báo thức + reo kèn quân đội -> Bấm "Đã xong" / "Hoãn"
```
