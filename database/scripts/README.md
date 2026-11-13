# SQL Scripts — Chat BLN

## Danh sách file

| File | Mô tả | Tác giả |
|------|-------|---------|
| `db.sql` | Schema chính — DDL đầy đủ 5 bảng + sample data (production) | TV1 — Sơn |
| `schema_private_chat.sql` | Schema tách riêng 4 bảng lõi cho chat 1-1 (dev/test) | TV2 — Đức |

## Cách chạy

### Lần đầu (tạo mới toàn bộ)

```bash
mysql -u root -p < db.sql
```

Script tự xóa bảng cũ (nếu có) rồi tạo lại + insert dữ liệu mẫu.

### Tài khoản mẫu

| Username | Mật khẩu | Tên |
|----------|----------|-----|
| `son_tv1` | `123456` | Nguyễn Giang Sơn |
| `duc_tv2` | `123456` | Đức |
| `hieu_tv3` | `123456` | Hiếu |
| `luong_tv4` | `123456` | Lương |

> Mật khẩu đã mã hóa BCrypt (`$2a$10$...`), dùng để đăng nhập test qua API.

## Bảng trong hệ thống

| # | Bảng | Chức năng |
|---|------|-----------|
| 1 | `users` | Tài khoản người dùng |
| 2 | `friendships` | Quan hệ kết bạn (PENDING / ACCEPTED / REJECTED) |
| 3 | `conversations` | Cuộc hội thoại (PRIVATE 1-1 hoặc GROUP) |
| 4 | `messages` | Tin nhắn trong conversation |
| 5 | `conversation_members` | Thành viên tham gia conversation |
