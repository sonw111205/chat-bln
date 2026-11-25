# ERD — Chat BLN Database Design

Sơ đồ quan hệ thực thể (Entity-Relationship Diagram) cho toàn bộ cơ sở dữ liệu `chat_bln` (7 bảng chuẩn hóa).

Nguồn DDL chính thức: [`db.sql`](../scripts/db.sql)

---

## Sơ đồ trực quan (SVG — 7 bảng)

![ERD Chat BLN](./erd_chat_bln.svg)

---

## ERD toàn hệ thống — Mermaid (7 bảng)

```mermaid
erDiagram
    users ||--o{ friendships : "gửi lời mời (requester_id)"
    users ||--o{ friendships : "nhận lời mời (addressee_id)"
    users ||--o{ friend_request_logs : "nhật ký gửi (requester_id)"
    users ||--o{ friend_request_logs : "nhật ký nhận (addressee_id)"
    users ||--o{ conversations : "tạo (created_by)"
    users ||--o{ conversation_members : "tham gia (user_id)"
    users ||--o{ messages : "gửi (sender_id)"
    users ||--o{ hidden_messages : "ẩn riêng FOR_ME (user_id)"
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

    friend_request_logs {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT requester_id FK "-> users.id CASCADE"
        BIGINT addressee_id FK "-> users.id CASCADE"
        DATETIME_3 created_at "DEFAULT NOW(3), INDEX"
    }

    conversations {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_100 name "NULL khi PRIVATE"
        VARCHAR_20 type "PRIVATE | GROUP"
        BIGINT created_by FK "-> users.id SET NULL"
        DATETIME_3 created_at "DEFAULT NOW(3)"
        DATETIME_3 updated_at "ON UPDATE NOW(3)"
    }

    conversation_members {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT conversation_id FK "-> conversations.id CASCADE"
        BIGINT user_id FK "-> users.id CASCADE"
        VARCHAR_20 role "ADMIN | MEMBER"
        BIGINT last_read_message_id FK "-> messages.id SET NULL"
        DATETIME_3 joined_at "DEFAULT NOW(3)"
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

    hidden_messages {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT user_id FK "-> users.id CASCADE"
        BIGINT message_id FK "-> messages.id CASCADE"
        DATETIME_3 created_at "DEFAULT NOW(3)"
    }
```

---

## Tổng quan vai trò 7 bảng

| # | Bảng | Vai trò nghiệp vụ |
|---|------|-------------------|
| 1 | `users` | Hồ sơ người dùng, xác thực BCrypt và trạng thái trực tuyến (`is_online`, `last_seen`) |
| 2 | `friendships` | Trạng thái quan hệ kết bạn hiện hành (`PENDING`, `ACCEPTED`, `REJECTED`); xóa khi hủy kết bạn để về trạng thái chưa kết bạn |
| 3 | `friend_request_logs` | Nhật ký từng lượt gửi lời mời kết bạn dùng để kiểm soát giới hạn **tối đa 5 lần/ngày/người nhận** chống spam |
| 4 | `conversations` | Phòng trò chuyện 1-1 (`PRIVATE`) hoặc nhóm nhiều thành viên (`GROUP`) |
| 5 | `conversation_members` | Danh sách thành viên hội thoại kèm vai trò (`ADMIN` / `MEMBER`) và mốc đọc tin nhắn |
| 6 | `messages` | Nội dung tin nhắn và tệp đính kèm (`IMAGE`, `VIDEO`, `FILE`, `LINK`); xóa tại đây khi thu hồi với mọi người (`FOR_EVERYONE`) |
| 7 | `hidden_messages` | Lưu các dòng tin nhắn người dùng chọn **Xóa ở phía tôi** (`FOR_ME`) mà không ảnh hưởng người khác |

---

## Indexes tối ưu

| Bảng | Index | Cột | Mục đích |
|------|-------|-----|----------|
| `users` | `uq_users_username` | `username` | Unique, tra cứu đăng nhập |
| `users` | `idx_users_email` | `email` | Kiểm tra trùng email & tra cứu hồ sơ |
| `users` | `idx_users_full_name` | `full_name` | Tìm kiếm bạn bè theo họ tên |
| `users` | `idx_users_online` | `is_online` | Lọc trạng thái trực tuyến |
| `friendships` | `uq_friendship` | `(requester_id, addressee_id)` | Unique pair, chống bản ghi trùng lặp |
| `friendships` | `idx_friend_addressee_status` | `(addressee_id, status)` | Lấy danh sách lời mời `PENDING` đã nhận |
| `friendships` | `idx_friend_requester_status` | `(requester_id, status)` | Lấy danh sách lời mời đã gửi / bạn bè |
| `friend_request_logs` | `idx_frl_pair_time` | `(requester_id, addressee_id, created_at)` | Đếm nhanh số lượt gửi lời mời trong ngày (`00:00` – `24:00`, giới hạn ≤ 5) |
| `conversations` | `idx_conv_created_by` | `created_by` | Tra cứu người tạo cuộc trò chuyện |
| `conversations` | `idx_conv_type` | `type` | Lọc `PRIVATE` / `GROUP` |
| `messages` | `idx_msg_conv_time_id` | `(conversation_id, created_at, id)` | **Query lịch sử tin nhắn** — composite index chính |
| `messages` | `idx_msg_sender` | `sender_id` | Tra cứu tin nhắn theo người gửi |
| `conversation_members` | `uq_conv_member` | `(conversation_id, user_id)` | Chống thêm trùng thành viên vào hội thoại |
| `conversation_members` | `idx_cm_user` | `user_id` | Tìm toàn bộ hội thoại mà user tham gia |
| `conversation_members` | `idx_cm_last_read` | `last_read_message_id` | Tối ưu đối chiếu tin nhắn đã đọc |
| `hidden_messages` | `uq_hm_user_message` | `(user_id, message_id)` | Đảm bảo mỗi user chỉ đánh dấu ẩn 1 lần cho mỗi tin nhắn |
| `hidden_messages` | `idx_hm_user` / `idx_hm_message` | `user_id` / `message_id` | Lọc `NOT EXISTS` tốc độ cao khi tải lịch sử tin nhắn |

---

## Constraints nghiệp vụ

| Constraint | Bảng | Quy tắc |
|-----------|------|---------|
| `chk_friend_not_self` | `friendships` | Không tự kết bạn với chính mình (`requester_id <> addressee_id`) |
| `chk_friend_status` | `friendships` | `status` chỉ nhận `PENDING`, `ACCEPTED`, `REJECTED` |
| `chk_conv_type` | `conversations` | `type` chỉ nhận `PRIVATE`, `GROUP` |
| `chk_conv_name` | `conversations` | `PRIVATE` → `name IS NULL`; `GROUP` → `name IS NOT NULL` |
| `chk_cm_role` | `conversation_members` | `role` chỉ nhận `ADMIN`, `MEMBER` |
| Giới hạn tầng Service | `friend_request_logs` | Tối đa `5` lời mời kết bạn / ngày từ `requester_id` tới `addressee_id` |

---

## Luồng dữ liệu chính

```mermaid
flowchart LR
    R["Đăng ký (/register)"] -->|POST /api/auth/register<br/>INSERT users| U["Tài khoản & Hồ sơ"]
    U -->|POST /api/friends/request<br/>Check friend_request_logs <= 5/ngày| B["Chờ xác nhận (PENDING)"]
    B -->|PUT /api/friends/:id/reject| RJ["Từ chối (Cho phép gửi lại <= 5 lần/ngày)"]
    RJ -.->|Gửi lại lời mời| B
    B -->|PUT /api/friends/:id/accept<br/>UPDATE ACCEPTED| C["Đã kết bạn"]
    C -->|DELETE /api/friends/:userId<br/>DELETE friendships| UF["Hủy kết bạn (Khóa gửi tin 1-1 mới)"]
    UF -.->|Kết bạn lại| B
    C -->|POST /api/conversations/private / group| D["Hội thoại 1-1 & Nhóm"]
    D -->|POST /api/conversations/:id/messages| F["Nhắn tin & STOMP Realtime"]
    F -->|POST .../messages/delete| DEL["Xóa FOR_ME (hidden_messages) / FOR_EVERYONE"]
```
