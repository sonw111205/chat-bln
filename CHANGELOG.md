# Changelog — Chat BLN Web & Backend

Quy ước phiên bản: `1.0.x` / `1.x.x` cho các bản cập nhật và sửa lỗi nhỏ (mỗi bậc tối đa `10`, ví dụ `1.0.10` → `1.1.0`); `x.0.0` dành cho thay đổi lớn về kiến trúc, ngôn ngữ lập trình, nâng phiên bản HĐH tối thiểu hoặc đại tu UI/UX.

## v1.0.1 — Chat BLN Web & Backend (2026-11-26 00:44 UTC+7)

- **Phiên bản**: `v1.0.1` (Build `10001`)
- **Phân loại**: Bản cập nhật & sửa lỗi nhỏ (`1.x.x`, giới hạn tối đa `.10`)

### ✨ Tính năng mới
- feat(presence): persist presence_status in MariaDB and broadcast realtime ONLINE/IDLE/SLEEP/DND/OFFLINE via STOMP (`da3a00b`)
- feat: add group member list and unfriend/re-friend flow with 1-1 chat lock (`1d612e6`)
- feat: add single and multi-select message deletion (for me & for everyone) (`a249ece`)
- feat(deploy): add Tailscale Nginx config, prod SPA server, and HTTPS CORS (`9961207`)
- feat: add mobile-ready UI, group chat, media uploads, and native WS (`221cc19`)
- feat: connect realtime chat, user profiles, presence, and redesign UI (`28c6cb4`)

### 🐛 Sửa lỗi
- fix(fullstack): fix forgot-password DB OTP, sent request metadata & cancel, avatar upload/urls, group sync, and email uniqueness (`6960d2f`)
- fix(friends): allow re-sending rejected friend requests with 5/day anti-spam limit (`5d16508`)
- fix(chat): persist conversation history deletion in database (`a1f4c24`)

### 🔧 Cải tiến & Bảo trì
- ci(release): auto-bump version (max .10 per slot), generate changelog, and publish GitHub Release on build (`9f639c1`)
- docs(erd): update ERD diagram and documentation to 7 normalized tables (`a126669`)
- Hoàn thiện UI/UX, các chức năng còn lại. Thêm chế độ tối. (`7086ecf`)

## v1.0.0 — Chat BLN Web & Backend (Bản nền tảng ban đầu)

- **Phiên bản**: `v1.0.0` (Build `10000`)
- **Phân loại**: Bản phát hành nền tảng đầu tiên (`Major 1.0.0`)

### ✨ Tính năng nền tảng
- Hệ thống nhắn tin thời gian thực 1-1 và nhóm với Spring Boot 4 (Java 21), STOMP WebSocket, Angular SPA và MariaDB 7 bảng chuẩn hóa.
- Quản lý kết bạn (gửi lời mời giới hạn 5 lần/ngày/người nhận, thu hồi lời mời đã gửi, chấp nhận, từ chối, hủy kết bạn).
- Xóa tin nhắn đơn lẻ hoặc chọn nhiều dòng tin nhắn (`Xóa ở phía tôi` & `Thu hồi với mọi người`), xóa lịch sử hội thoại.
- Đồng bộ realtime 5 trạng thái hoạt động (`Online`, `Idle`, `Sleep`, `DND`, `Offline`) trên toàn hệ thống.
- Đính kèm hình ảnh, video, tệp tin (tối đa 50MB) và khôi phục mật khẩu xác thực OTP trực tiếp trên MariaDB.
