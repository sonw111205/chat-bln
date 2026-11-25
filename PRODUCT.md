# Product

<!-- impeccable:product-schema 1 -->

## Platform

adaptive

## Users

Sinh viên, nhóm phát triển phần mềm và người dùng cá nhân cần trao đổi tin nhắn văn bản, tệp đính kèm và cộng tác nhóm theo thời gian thực trên trình duyệt Web (Desktop, Tablet, Mobile), iPhone/iPad (iOS 18+) và thiết bị Android.

## Product Purpose

Chat BLN cung cấp nền tảng nhắn tin trực tuyến 1-1 và nhóm đa nền tảng với độ trễ thấp qua STOMP WebSocket, quản lý kết bạn chống spam, phân quyền quản trị nhóm 3 cấp và chia sẻ tài liệu trực tiếp mà không phụ thuộc dịch vụ đám mây bên thứ ba.

## Positioning

Hệ thống nhắn tin tự chủ (self-hosted) đồng bộ tức thì trạng thái hiện diện 5 chế độ, thu hồi/ẩn tin nhắn theo phạm vi cá nhân hoặc toàn phòng và kiểm soát tham gia nhóm Công khai/Riêng tư qua liên kết mời trên cả Web, iOS Native và Android Native.

## Operating Context

- Người dùng mở ứng dụng liên tục trong ngày làm việc hoặc học tập dưới cả môi trường sáng và tối.
- Giao tiếp diễn ra song song giữa trình duyệt máy tính (`https://chat-bln.fishu.io.vn`) và ứng dụng gốc trên điện thoại.

## Capabilities and Constraints

- **Web Stack bắt buộc bảo toàn**: TypeScript 6, Angular 22 Standalone Components, RxJS 7.8, STOMP over SockJS (`/ws`), REST API Spring Boot 4.1.2 (`/api/**`) và MariaDB (`chat_bln`).
- **Mobile Native Stacks**: Swift + SwiftUI (iOS 18+, Apple HIG) và Kotlin + Jetpack Compose (Android Material Design 3, Raw STOMP `/ws-native`).
- **Nghiệp vụ cốt lõi phải bảo toàn 100%**: Đăng ký, Đăng nhập JWT, Quên mật khẩu OTP 6 số, Hồ sơ & Avatar, 5 chế độ hiện diện (`ONLINE`, `IDLE`, `SLEEP`, `DND`, `OFFLINE`), Kết bạn / Thu hồi / Hủy kết bạn (giới hạn 5 lời mời/ngày), Chat 1-1 & Nhóm, Trưởng nhóm / Phó nhóm / Đổi trưởng nhóm, Nhóm Công khai & Riêng tư kèm link `/join/:inviteCode` và duyệt yêu cầu tham gia, Xóa 1 hoặc nhiều tin nhắn (`FOR_ME` / `FOR_EVERYONE`), Tải ảnh/video/tệp tới 50MB.
- Không sử dụng dữ liệu giả lập, nút bấm chết (dead actions) hoặc tài nguyên placeholder bên ngoài.

## Brand Commitments

- Tên sản phẩm: **Chat BLN**.
- Ngôn ngữ hiển thị: Tiếng Việt rõ ràng, súc tích, chuẩn thuật ngữ sản phẩm.

## Product Principles

1. **Minimalism over Decoration**: Loại bỏ mọi chi tiết trang trí, hiệu ứng kính mờ hoặc chuyển màu không phục vụ tác vụ.
2. **Functionality over Appearance**: Mọi thành phần hiển thị đều gắn với hành động và dữ liệu thật.
3. **Performance by Design**: Tải tức thì, tách nhỏ gói mã (code-splitting), không chặn luồng chính.
4. **Platform Authenticity**: Web chuẩn Semantic HTML, iOS chuẩn Apple HIG, Android chuẩn Material Design 3.

## Accessibility & Inclusion

- Đạt chuẩn **WCAG 2.2 Level AA** trên Web (tương phản văn bản >= 4.5:1, thành phần giao diện >= 3:1, điều hướng bàn phím đầy đủ, `:focus-visible`, `prefers-reduced-motion`, phóng chữ 200% và reflow 320px).
- Hỗ trợ Dynamic Type & VoiceOver trên iOS; hỗ trợ Font Scaling (`sp`), Dynamic Color và TalkBack trên Android.
