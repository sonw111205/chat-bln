# Changelog — Chat BLN Web & Backend

Quy ước phiên bản: `1.0.x` / `1.x.x` cho các bản cập nhật và sửa lỗi nhỏ (mỗi bậc tối đa `10`, ví dụ `1.0.10` → `1.1.0`); `x.0.0` dành cho thay đổi lớn về kiến trúc, ngôn ngữ lập trình, nâng phiên bản HĐH tối thiểu hoặc đại tu UI/UX.

## v1.0.0 — Chat BLN Web & Backend (Bản nền tảng ban đầu)

- **Phiên bản**: `v1.0.0` (Build `10000`)
- **Phân loại**: Bản phát hành nền tảng đầu tiên (`Major 1.0.0`)

### ✨ Tính năng nền tảng
- Hệ thống nhắn tin thời gian thực 1-1 và nhóm với Spring Boot 4 (Java 21), STOMP WebSocket, Angular SPA và MariaDB 7 bảng chuẩn hóa.
- Quản lý kết bạn (gửi lời mời giới hạn 5 lần/ngày/người nhận, thu hồi lời mời đã gửi, chấp nhận, từ chối, hủy kết bạn).
- Xóa tin nhắn đơn lẻ hoặc chọn nhiều dòng tin nhắn (`Xóa ở phía tôi` & `Thu hồi với mọi người`), xóa lịch sử hội thoại.
- Đồng bộ realtime 5 trạng thái hoạt động (`Online`, `Idle`, `Sleep`, `DND`, `Offline`) trên toàn hệ thống.
- Đính kèm hình ảnh, video, tệp tin (tối đa 50MB) và khôi phục mật khẩu xác thực OTP trực tiếp trên MariaDB.
