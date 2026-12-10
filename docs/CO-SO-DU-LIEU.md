# Thiết kế Cơ sở Dữ liệu – Nhắc Nè

Hệ thống sử dụng **PostgreSQL 15** trên Supabase, gồm **7 bảng nghiệp vụ** trong schema `public` liên kết chặt chẽ với bảng định danh `auth.users` của Supabase Auth. Toàn bộ thời gian nhắc nhở đều được chuẩn hoá về **UTC (`timestamptz`)** dựa trên múi giờ của người dùng (mặc định `Asia/Ho_Chi_Minh`).

---

## 1. Sơ đồ Thực thể – Liên kết (ERD)

```mermaid
erDiagram
    AUTH_USERS ||--|| PROFILES : "1-1 hồ sơ"
    AUTH_USERS ||--o{ CATEGORIES : "sở hữu"
    AUTH_USERS ||--o{ TASKS : "tạo việc"
    CATEGORIES ||--o{ TASKS : "phân loại"
    AUTH_USERS ||--o{ PUSH_SUBSCRIPTIONS : "đăng ký thiết bị"
    AUTH_USERS ||--o{ SHARED_LISTS : "làm chủ nhóm"
    SHARED_LISTS ||--o{ SHARED_LIST_MEMBERS : "có thành viên"
    AUTH_USERS ||--o{ SHARED_LIST_MEMBERS : "tham gia"
    SHARED_LISTS ||--o{ SHARED_LIST_ITEMS : "chứa mục"

    PROFILES {
        uuid id PK "FK -> auth.users"
        text display_name "Tên hiển thị"
        text timezone "Mặc định Asia/Ho_Chi_Minh"
        boolean weekly_plan_reminder "Nhắc CN 20:00"
        timestamptz created_at
    }

    CATEGORIES {
        uuid id PK
        uuid user_id FK
        text name "Học / Làm / Cá nhân / Khác"
        text color "Mã màu HEX"
        timestamptz created_at
    }

    TASKS {
        uuid id PK
        uuid user_id FK
        uuid category_id FK
        text title
        text note
        date date "YYYY-MM-DD"
        time time "HH:mm (nullable)"
        int remind_offset_min "0/5/15/30/60"
        timestamptz remind_at "UTC (Trigger tự tính)"
        text repeat "none/daily/weekdays/weekly/lunar_*"
        boolean done
        timestamptz done_at
        boolean reminded "Chống gửi lặp"
        timestamptz created_at
    }

    PUSH_SUBSCRIPTIONS {
        uuid id PK
        uuid user_id FK
        text endpoint UK "URL Push Service"
        text p256dh "Khoá mã hoá"
        text auth "Token xác thực"
        text user_agent "Thiết bị"
        timestamptz created_at
    }

    SHARED_LISTS {
        uuid id PK
        uuid owner_id FK
        text name "Vd: Đi Đà Lạt"
        text invite_code UK "Mã mời 10 ký tự"
        text list_type "general / trip"
        text location "Địa điểm đi chơi"
        date event_date "Ngày sự kiện"
        time event_time "Giờ sự kiện"
        int remind_offset_min "Nhắc trước (phút)"
        timestamptz remind_at "UTC (Trigger tự tính)"
        boolean reminded
        text event_note
        timestamptz created_at
    }

    SHARED_LIST_MEMBERS {
        uuid list_id PK,FK
        uuid user_id PK,FK
        text display_name
        timestamptz joined_at
    }

    SHARED_LIST_ITEMS {
        uuid id PK
        uuid list_id FK
        uuid created_by FK
        text title
        text section "task / packing / place"
        date due_date
        boolean done
        text done_by_name "Tên người tick xong"
        timestamptz created_at
    }
```

---

## 2. Mô tả chi tiết các bảng

### 2.1. `profiles`
Lưu thông tin cá nhân hoá của từng tài khoản (tự động tạo qua trigger `on_auth_user_created` ngay khi người dùng đăng nhập lần đầu).
- `id` (`uuid`, PK, FK → `auth.users.id`): Trùng khớp 1–1 với tài khoản đăng nhập.
- `display_name` (`text`): Tên hiển thị trong app và nhóm chung.
- `timezone` (`text`, mặc định `'Asia/Ho_Chi_Minh'`): Múi giờ để trigger PostgreSQL quy đổi `remind_at` sang UTC.
- `weekly_plan_reminder` (`boolean`, mặc định `true`): Bật/tắt thông báo nhắc lên kế hoạch tuần lúc 20:00 Chủ nhật.

### 2.2. `categories`
Lưu danh sách nhóm màu phân loại công việc. Khi đăng ký mới, trigger tự khởi tạo 4 nhóm mặc định: **Học** (`#2F6FED`), **Làm** (`#E8772E`), **Cá nhân** (`#2E9E6A`), **Khác** (`#8A8798`).

### 2.3. `tasks`
Bảng lõi lưu công việc cá nhân:
- `date` (`date`) & `time` (`time`, nullable): Ngày và giờ thực hiện.
- `remind_offset_min` (`integer`, nullable): Nhắc trước 0 / 5 / 15 / 30 / 60 phút.
- `remind_at` (`timestamptz`, nullable): **Trigger `compute_task_remind_at` tự động tính** theo công thức `((date + time) - remind_offset_min) AT TIME ZONE user.timezone`.
- `repeat` (`text`): Hỗ trợ 6 chế độ: `none`, `daily`, `weekdays`, `weekly`, `lunar_monthly` (lặp hàng tháng theo Âm lịch), `lunar_yearly` (lặp hàng năm theo Âm lịch – ngày giỗ/lễ).
- `reminded` (`boolean`, mặc định `false`): Đánh dấu đã gửi push chưa; tự động reset về `false` khi người dùng sửa ngày/giờ/mốc nhắc.
- **Partial Index `idx_tasks_pending_reminders`:** Chỉ đánh chỉ mục trên các dòng `where done = false and reminded = false and remind_at is not null` giúp truy vấn cron mỗi phút đạt tốc độ mili-giây.

### 2.4. `push_subscriptions`
Lưu thông tin đăng ký Web Push của từng thiết bị (một người dùng có thể nhận nhắc nhở đồng thời trên cả iPhone, Android và máy tính). Cột `endpoint` có ràng buộc `UNIQUE` để tránh trùng lặp.

### 2.5. `shared_lists`, `shared_list_members`, `shared_list_items`
Bộ 3 bảng phục vụ tính năng **Danh sách chung & Lập kế hoạch đi chơi**:
- `shared_lists`: Chứa thông tin nhóm, mã mời `invite_code`, loại nhóm (`general` hoặc `trip`), địa điểm (`location`), ngày/giờ sự kiện và trigger `compute_shared_list_remind_at` tự tính thời điểm báo thức chung cho cả nhóm.
- `shared_list_members`: Quan hệ nhiều-nhiều giữa người dùng và nhóm (khoá chính tổ hợp `(list_id, user_id)`).
- `shared_list_items`: Chứa các mục công việc (`section = 'task'`), danh sách chuẩn bị đồ (`section = 'packing'`) và danh sách địa điểm muốn đi (`section = 'place'`), kèm `done_by_name` ghi nhận ai đã hoàn thành.

---

## 3. Chính sách bảo mật Row Level Security (RLS)

Mọi bảng đều bật `ENABLE ROW LEVEL SECURITY` và cấp quyền tường minh cho role `authenticated` & `service_role`:

| Bảng | Chính sách RLS (Policy) | Mục đích bảo mật |
|---|---|---|
| `profiles` | `id = auth.uid()` (SELECT/INSERT/UPDATE) | Chỉ đọc/sửa hồ sơ của chính mình |
| `categories` | `user_id = auth.uid()` (ALL) | Cô lập hoàn toàn nhóm màu từng người |
| `tasks` | `user_id = auth.uid()` (ALL) | Chống truy cập trái phép việc người khác (chống IDOR) |
| `push_subscriptions` | `user_id = auth.uid()` (ALL) | Bảo vệ khoá push cá nhân |
| `shared_lists` | SELECT/UPDATE: `owner_id = auth.uid() OR is_shared_list_member(id)`; DELETE: chỉ `owner_id = auth.uid()` | Thành viên cùng cộng tác; chỉ chủ nhóm được xoá nhóm |
| `shared_list_members` | SELECT: thành viên trong nhóm; INSERT qua RPC `join_shared_list(code)` | Không cho phép quét trộm danh sách nhóm bằng SQL |
| `shared_list_items` | `is_shared_list_member(list_id)` (ALL) | Chỉ thành viên trong nhóm được thêm/tick/xoá mục |

> **Kỹ thuật chống đệ quy RLS:** Hàm helper `public.is_shared_list_member(p_list_id)` được khai báo với `SECURITY DEFINER` và `STABLE` để kiểm tra quyền thành viên nhanh, an toàn và không gây vòng lặp vô hạn khi PostgreSQL đánh giá policy.
