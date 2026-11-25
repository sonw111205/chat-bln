# ERD — Chat BLN Database Design

Sơ đồ quan hệ thực thể (Entity-Relationship Diagram) cho toàn bộ cơ sở dữ liệu `chat_bln`.

Nguồn DDL: [`db.sql`](../scripts/db.sql)

---

## Sơ đồ trực quan (SVG)

![ERD Chat BLN](./erd_chat_bln.svg)

---

## ERD toàn hệ thống — Mermaid (6 bảng)

```mermaid
erDiagram
    users ||--o{ friendships : "gửi lời mời (requester_id)"
    users ||--o{ friendships : "nhận lời mời (addressee_id)"
    users ||--o{ conversations : "tạo (created_by)"
    users ||--o{ conversation_members : "tham gia (user_id)"
    users ||--o{ messages : "gửi (sender_id)"
    users ||--o{ hidden_messages : "ẩn riêng (user_id)"
    conversations ||--o{ conversation_members : "chứa thành viên"
    conversations ||--o{ messages : "chứa tin nhắn"
    messages ||--o| conversation_members : "last_read_message_id"
    messages ||--o{ hidden_messages : "bị ẩn (message_id)"

    users {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_50 username UK "NOT NULL, UNIQUE"
        VARCHAR_255 password "NOT NULL, BCrypt"
        VARCHAR_100 full_name "NOT NULL"
        VARCHAR_120 email "NULL, INDEX"
        VARCHAR_20 phone "NULL"
        VARCHAR_20 gender "DEFAULT Khác"
        DATE dob "NULL"
        VARCHAR_300 bio "NULL"
        MEDIUMTEXT avatar_url "NULL"
        BOOLEAN is_online "DEFAULT FALSE"
        DATETIME_3 last_seen "NULL"
        DATETIME_3 created_at "DEFAULT NOW(3)"
        DATETIME_3 updated_at "ON UPDATE NOW(3)"
    }

    friendships {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT requester_id FK "-> users.id CASCADE"
        BIGINT addressee_id FK "-> users.id CASCADE"
        VARCHAR_20 status "PENDING | ACCEPTED | REJECTED"
        DATETIME_3 created_at "DEFAULT NOW(3)"
        DATETIME_3 updated_at "ON UPDATE NOW(3)"
    }

    conversations {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_100 name "NULL khi PRIVATE"
        VARCHAR_20 type "PRIVATE | GROUP"
        BIGINT created_by FK "-> users.id SET NULL"
        DATETIME_3 created_at "DEFAULT NOW(3)"
        DATETIME_3 updated_at "ON UPDATE NOW(3)"
    }

    messages {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT conversation_id FK "-> conversations.id CASCADE"
        BIGINT sender_id FK "-> users.id CASCADE"
        TEXT content "NOT NULL"
        VARCHAR_500 attachment_url "NULL"
        VARCHAR_20 attachment_type "IMAGE|VIDEO|FILE|LINK"
        VARCHAR_255 attachment_name "NULL"
        VARCHAR_30 attachment_size "NULL"
        DATETIME_3 created_at "DEFAULT NOW(3)"
    }

    conversation_members {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT conversation_id FK "-> conversations.id CASCADE"
        BIGINT user_id FK "-> users.id CASCADE"
        VARCHAR_20 role "ADMIN | MEMBER"
        BIGINT last_read_message_id FK "-> messages.id SET NULL"
        DATETIME_3 joined_at "DEFAULT NOW(3)"
    }

    hidden_messages {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "-> users.id CASCADE"
        BIGINT message_id FK "-> messages.id CASCADE"
        DATETIME_3 created_at "DEFAULT NOW(3)"
    }
```

---

## Indexes tối ưu

| Bảng | Index | Cột | Mục đích |
|------|-------|-----|----------|
| `users` | `uq_users_username` | `username` | Unique, tra cứu đăng nhập |
| `users` | `idx_users_email` | `email` | Kiểm tra trùng email khi đăng ký & đăng nhập bằng email |
| `users` | `idx_users_full_name` | `full_name` | Tìm kiếm bạn bè theo họ tên |
| `users` | `idx_users_online` | `is_online` | Lọc trạng thái trực tuyến |
| `friendships` | `uq_friendship` | `(requester_id, addressee_id)` | Unique pair, chống gửi trùng lời mời |
| `friendships` | `idx_friend_addressee_status` | `(addressee_id, status)` | Lấy danh sách lời mời `PENDING` đã nhận |
| `friendships` | `idx_friend_requester_status` | `(requester_id, status)` | Lấy danh sách lời mời đã gửi / bạn bè |
| `conversations` | `idx_conv_created_by` | `created_by` | Tra cứu người tạo cuộc trò chuyện |
| `conversations` | `idx_conv_type` | `type` | Lọc `PRIVATE` / `GROUP` |
| `messages` | `idx_msg_conv_time_id` | `(conversation_id, created_at, id)` | **Query lịch sử tin nhắn** — composite index chính |
| `messages` | `idx_msg_sender` | `sender_id` | Tra cứu tin nhắn theo người gửi |
| `conversation_members` | `uq_conv_member` | `(conversation_id, user_id)` | Chống thêm trùng thành viên vào hội thoại |
| `conversation_members` | `idx_cm_user` | `user_id` | Tìm toàn bộ hội thoại mà user tham gia |
| `conversation_members` | `idx_cm_last_read` | `last_read_message_id` | Tối ưu đối chiếu tin nhắn đã đọc |

---

## Constraints nghiệp vụ

| Constraint | Bảng | Quy tắc |
|-----------|------|---------|
| `chk_friend_not_self` | `friendships` | Không tự kết bạn với chính mình (`requester_id <> addressee_id`) |
| `chk_friend_status` | `friendships` | `status` chỉ nhận `PENDING`, `ACCEPTED`, `REJECTED` |
| `chk_conv_type` | `conversations` | `type` chỉ nhận `PRIVATE`, `GROUP` |
| `chk_conv_name` | `conversations` | `PRIVATE` → `name IS NULL`; `GROUP` → `name IS NOT NULL` |
| `chk_cm_role` | `conversation_members` | `role` chỉ nhận `ADMIN`, `MEMBER` |

---

## Luồng dữ liệu chính

```mermaid
flowchart LR
    R["Đăng ký (/register)"] -->|POST /api/auth/register<br/>INSERT users| U["Tài khoản & Hồ sơ"]
    U -->|PUT /api/users/me<br/>UPDATE users| U
    U -->|POST /api/friends/request<br/>INSERT friendships PENDING| B["Chờ xác nhận"]
    B -->|PUT /api/friends/:id/accept<br/>UPDATE ACCEPTED| C["Đã kết bạn"]
    C -->|POST /api/conversations/private<br/>INSERT conversations + 2 members| D["Hội thoại 1-1"]
    D -->|POST /api/conversations/:id/messages<br/>INSERT messages + STOMP broadcast| F["Nhắn tin Realtime"]
```
