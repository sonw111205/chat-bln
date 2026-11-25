# ERD — Chat BLN Database Design

Sơ đồ quan hệ thực thể (Entity-Relationship Diagram) cho toàn bộ cơ sở dữ liệu `chat_bln` (8 bảng chuẩn hóa).

Nguồn DDL chính thức: [`db.sql`](../scripts/db.sql)

---

## Sơ đồ trực quan (SVG — 8 bảng)

![ERD Chat BLN](./erd_chat_bln.svg)

---

## ERD toàn hệ thống — Mermaid (8 bảng)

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
    users ||--o{ group_join_requests : "xin vào nhóm (user_id)"
    users ||--o{ group_join_requests : "duyệt yêu cầu (reviewed_by)"
    conversations ||--o{ conversation_members : "chứa thành viên"
    conversations ||--o{ messages : "chứa tin nhắn"
    conversations ||--o{ group_join_requests : "yêu cầu vào nhóm riêng"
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
        VARCHAR_20 presence_status "ONLINE|IDLE|SLEEP|DND|OFFLINE"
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
        VARCHAR_20 group_visibility "PUBLIC | PRIVATE | NULL"
        VARCHAR_32 invite_code UK "UNIQUE, NULL khi PRIVATE"
        BIGINT created_by FK "-> users.id SET NULL"
        DATETIME_3 created_at "DEFAULT NOW(3)"
        DATETIME_3 updated_at "ON UPDATE NOW(3)"
    }

    conversation_members {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT conversation_id FK "-> conversations.id CASCADE"
        BIGINT user_id FK "-> users.id CASCADE"
        VARCHAR_20 role "ADMIN | DEPUTY | MEMBER"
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

    group_join_requests {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT conversation_id FK "-> conversations.id CASCADE"
        BIGINT user_id FK "-> users.id CASCADE"
        VARCHAR_20 status "PENDING | APPROVED | REJECTED"
        BIGINT reviewed_by FK "-> users.id SET NULL"
        DATETIME_3 created_at "DEFAULT NOW(3)"
        DATETIME_3 updated_at "ON UPDATE NOW(3)"
    }
```

---

## Tổng quan vai trò 8 bảng

| # | Bảng | Vai trò nghiệp vụ |
|---|------|-------------------|
| 1 | `users` | Hồ sơ người dùng, xác thực BCrypt và trạng thái hoạt động 5 chế độ (`is_online`, `presence_status`, `last_seen`) |
| 2 | `friendships` | Trạng thái quan hệ kết bạn hiện hành (`PENDING`, `ACCEPTED`, `REJECTED`); xóa khi hủy kết bạn để về trạng thái chưa kết bạn |
| 3 | `friend_request_logs` | Nhật ký từng lượt gửi lời mời kết bạn dùng để kiểm soát giới hạn **tối đa 5 lần/ngày/người nhận** chống spam |
| 4 | `conversations` | Phòng trò chuyện 1-1 (`PRIVATE`) hoặc nhóm (`GROUP`), phân loại nhóm Công khai (`PUBLIC`) / Riêng tư (`PRIVATE`) và mã link mời `invite_code` |
| 5 | `conversation_members` | Danh sách thành viên hội thoại kèm vai trò **Trưởng nhóm (`ADMIN`)**, **Phó nhóm (`DEPUTY`)**, **Thành viên (`MEMBER`)** và mốc đọc tin nhắn |
| 6 | `messages` | Nội dung tin nhắn và tệp đính kèm (`IMAGE`, `VIDEO`, `FILE`, `LINK`); xóa tại đây khi thu hồi với mọi người (`FOR_EVERYONE`) |
| 7 | `hidden_messages` | Lưu các dòng tin nhắn người dùng chọn **Xóa ở phía tôi** (`FOR_ME`) mà không ảnh hưởng người khác |
| 8 | `group_join_requests` | Quản lý yêu cầu tham gia nhóm riêng tư qua link mời (`PENDING`, `APPROVED`, `REJECTED`), được duyệt bởi Trưởng nhóm (`ADMIN`) hoặc Phó nhóm (`DEPUTY`) |

---

## Constraints nghiệp vụ chính

| Constraint | Bảng | Quy tắc |
|-----------|------|---------|
| `chk_friend_not_self` | `friendships` | Không tự kết bạn với chính mình (`requester_id <> addressee_id`) |
| `chk_friend_status` | `friendships` | `status` chỉ nhận `PENDING`, `ACCEPTED`, `REJECTED` |
| `chk_conv_type` | `conversations` | `type` chỉ nhận `PRIVATE`, `GROUP` |
| `chk_conv_name` | `conversations` | `PRIVATE` → `name IS NULL`; `GROUP` → `name IS NOT NULL` |
| `chk_conv_group_visibility` | `conversations` | `PRIVATE` → `group_visibility IS NULL`; `GROUP` → `group_visibility IN ('PUBLIC', 'PRIVATE')` |
| `uq_conv_invite_code` | `conversations` | Mã liên kết mời nhóm (`invite_code`) duy nhất trên toàn hệ thống |
| `chk_cm_role` | `conversation_members` | `role` chỉ nhận `ADMIN` (Trưởng nhóm), `DEPUTY` (Phó nhóm), `MEMBER` (Thành viên) |
| `chk_gjr_status` | `group_join_requests` | `status` chỉ nhận `PENDING`, `APPROVED`, `REJECTED` |
| Giới hạn tầng Service | `friend_request_logs` | Tối đa `5` lời mời kết bạn / ngày từ `requester_id` tới `addressee_id` |
