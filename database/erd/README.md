# ERD — Chat BLN Database Design

Sơ đồ quan hệ thực thể (Entity-Relationship Diagram) cho toàn bộ cơ sở dữ liệu `chat_bln`.

Nguồn: [`db.sql`](../scripts/db.sql)

---

## ERD toàn hệ thống (5 bảng)

```mermaid
erDiagram
    users ||--o{ friendships : "gửi lời mời"
    users ||--o{ friendships : "nhận lời mời"
    users ||--o{ conversations : "tạo"
    users ||--o{ conversation_members : "tham gia"
    users ||--o{ messages : "gửi"
    conversations ||--o{ conversation_members : "chứa thành viên"
    conversations ||--o{ messages : "chứa tin nhắn"
    messages ||--o| conversation_members : "last_read"

    users {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_50 username UK "NOT NULL, UNIQUE"
        VARCHAR_255 password "NOT NULL, BCrypt"
        VARCHAR_100 full_name "NOT NULL"
        VARCHAR_120 email "NULL"
        VARCHAR_20 phone "NULL"
        VARCHAR_20 gender "DEFAULT Khác"
        DATE dob "NULL"
        VARCHAR_300 bio "NULL"
        MEDIUMTEXT avatar_url "NULL"
        BOOLEAN is_online "DEFAULT FALSE"
        DATETIME_3 last_seen "NULL"
        DATETIME_3 created_at "DEFAULT NOW"
        DATETIME_3 updated_at "ON UPDATE NOW"
    }

    friendships {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT requester_id FK "-> users.id CASCADE"
        BIGINT addressee_id FK "-> users.id CASCADE"
        VARCHAR_20 status "PENDING | ACCEPTED | REJECTED"
        DATETIME_3 created_at "DEFAULT NOW"
        DATETIME_3 updated_at "ON UPDATE NOW"
    }

    conversations {
        BIGINT id PK "AUTO_INCREMENT"
        VARCHAR_100 name "NULL khi PRIVATE"
        VARCHAR_20 type "PRIVATE | GROUP"
        BIGINT created_by FK "-> users.id SET NULL"
        DATETIME_3 created_at "DEFAULT NOW"
        DATETIME_3 updated_at "ON UPDATE NOW"
    }

    messages {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT conversation_id FK "-> conversations.id CASCADE"
        BIGINT sender_id FK "-> users.id CASCADE"
        TEXT content "NOT NULL"
        DATETIME_3 created_at "DEFAULT NOW"
    }

    conversation_members {
        BIGINT id PK "AUTO_INCREMENT"
        BIGINT conversation_id FK "-> conversations.id CASCADE"
        BIGINT user_id FK "-> users.id CASCADE"
        VARCHAR_20 role "ADMIN | MEMBER"
        BIGINT last_read_message_id FK "-> messages.id SET NULL"
        DATETIME_3 joined_at "DEFAULT NOW"
    }
```

---

## Indexes tối ưu

| Bảng | Index | Cột | Mục đích |
|------|-------|-----|----------|
| `users` | `uq_users_username` | `username` | Unique, tra cứu đăng nhập |
| `users` | `idx_users_full_name` | `full_name` | Tìm kiếm theo tên |
| `users` | `idx_users_online` | `is_online` | Lọc user online |
| `friendships` | `uq_friendship` | `(requester_id, addressee_id)` | Unique pair, chống duplicate |
| `friendships` | `idx_friend_addressee_status` | `(addressee_id, status)` | Lấy danh sách lời mời PENDING |
| `friendships` | `idx_friend_requester_status` | `(requester_id, status)` | Lấy danh sách bạn bè |
| `conversations` | `idx_conv_type` | `type` | Lọc PRIVATE / GROUP |
| `messages` | `idx_msg_conv_time_id` | `(conversation_id, created_at, id)` | **Query lịch sử tin nhắn** — composite index chính |
| `messages` | `idx_msg_sender` | `sender_id` | Tra cứu tin nhắn theo người gửi |
| `conversation_members` | `uq_conv_member` | `(conversation_id, user_id)` | Unique pair |
| `conversation_members` | `idx_cm_user` | `user_id` | Tìm conversations user tham gia |

---

## Constraints kinh doanh

| Constraint | Bảng | Quy tắc |
|-----------|------|---------|
| `chk_friend_not_self` | `friendships` | Không tự kết bạn với chính mình |
| `chk_friend_status` | `friendships` | Status chỉ: PENDING, ACCEPTED, REJECTED |
| `chk_conv_type` | `conversations` | Type chỉ: PRIVATE, GROUP |
| `chk_conv_name` | `conversations` | PRIVATE → name IS NULL; GROUP → name IS NOT NULL |
| `chk_cm_role` | `conversation_members` | Role chỉ: ADMIN, MEMBER |

---

## Luồng dữ liệu chính

```mermaid
flowchart LR
    A["User A gửi lời mời"] -->|INSERT friendships<br/>status=PENDING| B["User B nhận"]
    B -->|UPDATE status=ACCEPTED| C["Đã kết bạn"]
    C -->|INSERT conversations<br/>type=PRIVATE| D["Tạo cuộc chat riêng"]
    D -->|INSERT conversation_members<br/>x2 rows| E["2 thành viên"]
    E -->|INSERT messages| F["Trao đổi tin nhắn"]
    F -->|UPDATE last_read_message_id| G["Đánh dấu đã đọc"]
```
