# SQL Scripts — Chat BLN

## Danh sách file

| File | Mô tả | Phụ trách |
|------|-------|-----------|
| `db.sql` | Schema chính — DDL đầy đủ 7 bảng + sample data (production) | TV1 — Sơn & TV2 — Đức |
| `schema_private_chat.sql` | Schema tách riêng phục vụ dev/test chat 1-1 | TV2 — Đức |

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

## 7 bảng trong hệ thống

| # | Bảng | Chức năng |
|---|------|-----------|
| 1 | `users` | Tài khoản & hồ sơ người dùng, trạng thái online |
| 2 | `friendships` | Quan hệ kết bạn hiện hành (`PENDING` / `ACCEPTED` / `REJECTED`) |
| 3 | `friend_request_logs` | Nhật ký lượt gửi lời mời kết bạn (giới hạn tối đa 5 lần/ngày/cặp chống spam) |
| 4 | `conversations` | Cuộc hội thoại (`PRIVATE` 1-1 hoặc `GROUP` nhóm) |
| 5 | `conversation_members` | Thành viên tham gia hội thoại (`ADMIN` / `MEMBER`) |
| 6 | `messages` | Tin nhắn & đính kèm trong hội thoại (`FOR_EVERYONE` xóa trực tiếp tại đây) |
| 7 | `hidden_messages` | Danh sách tin nhắn ẩn riêng ở phía từng người dùng (`FOR_ME`) |
