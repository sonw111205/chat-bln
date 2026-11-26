# Chat BLN — Hệ thống Nhắn tin Trực tuyến Đa nền tảng

[![Production Web](https://img.shields.io/badge/Live_Web-chat--bln.fishu.io.vn-0A84FF?style=for-the-badge&logo=googlechrome&logoColor=white)](https://chat-bln.fishu.io.vn)
[![Spring Boot](https://img.shields.io/badge/Spring_Boot-4.1.2-6DB33F?style=for-the-badge&logo=springboot&logoColor=white)](./backend)
[![Java](https://img.shields.io/badge/Java-21-ED8B00?style=for-the-badge&logo=openjdk&logoColor=white)](./backend)
[![Angular](https://img.shields.io/badge/Angular-22-DD0031?style=for-the-badge&logo=angular&logoColor=white)](./frontend)
[![MariaDB](https://img.shields.io/badge/MariaDB_%2F_MySQL-utf8mb4-003545?style=for-the-badge&logo=mariadb&logoColor=white)](./database)

**Chat BLN** là nền tảng nhắn tin thời gian thực (Realtime Messaging Platform) hỗ trợ trò chuyện cá nhân 1-1, trò chuyện nhóm nhiều thành viên, quản lý kết bạn, chia sẻ đa phương tiện và đồng bộ trạng thái hoạt động tức thì qua giao thức **STOMP over WebSocket** trên cả **Web**, **Android Native** và **iOS Native**.

---

## Hệ sinh thái Dự án

| Nền tảng | Kho mã nguồn / Truy cập | Mô tả |
| :--- | :--- | :--- |
| **Web Application (Live)** | [https://chat-bln.fishu.io.vn](https://chat-bln.fishu.io.vn) | Phiên bản Web SPA hoạt động trực tiếp trên môi trường Production |
| **Main Monorepo (Web + API + DB)** | [sonw111205/chat-bln](https://github.com/sonw111205/chat-bln) | Kho chính chứa Backend Spring Boot, Frontend Angular, Schema/ERD Database và cấu hình Nginx |
| **Android Native App** | [fishuvn/chat-bln-android](https://github.com/fishuvn/chat-bln-android) | Ứng dụng Android viết lại **100% Rust** (`v3.0.0` — Dioxus `0.7.10`, Tokio, Reqwest + Rustls, STOMP 1.2 + kiểm tra cập nhật GitHub Releases) — phát hành 3 gói `.apk` tại [Releases](https://github.com/fishuvn/chat-bln-android/releases) |
| **iOS Native App** | [fishuvn/chat-bln-ios](https://github.com/fishuvn/chat-bln-ios) | Ứng dụng iOS 18+ viết lại **100% Rust** (`v3.0.0` — Dioxus `0.7.10`, Tokio, Reqwest + Rustls, STOMP 1.2 + kiểm tra cập nhật GitHub Releases) — phát hành `.ipa` tại [Releases](https://github.com/fishuvn/chat-bln-ios/releases) |

---

## Tính năng nổi bật

### 1. Xác thực & Bảo mật Tài khoản
- Đăng ký, đăng nhập cơ chế **Stateless JWT (`Bearer Token`)** kết hợp mã hóa mật khẩu chuẩn **`BCrypt`**.
- **Quên mật khẩu qua mã OTP 6 chữ số** lưu trữ và đối chiếu trực tiếp trên cơ sở dữ liệu (hiệu lực 5 phút, giới hạn tối đa 5 lần nhập sai).
- Cập nhật hồ sơ cá nhân (họ tên, email kiểm tra chống trùng lặp, số điện thoại, giới tính, ngày sinh, tiểu sử và ảnh đại diện).
- Tự động dọn phiên đăng nhập và điều hướng an toàn khi token hết hạn (`401 Unauthorized`).

### 2. Trạng thái Hoạt động 5 Chế độ (Realtime Presence)
- Đồng bộ tức thì qua kênh STOMP `/topic/presence` với 5 chế độ hiển thị:
  - `ONLINE` — Đang hoạt động
  - `IDLE` — Tạm vắng
  - `SLEEP` — Đang ngủ
  - `DND` — Không làm phiền
  - `OFFLINE` — Ẩn trạng thái trực tuyến với mọi người nhưng vẫn duy trì kết nối nhận tin nhắn ngầm
- Tự động cập nhật thời điểm truy cập gần nhất (`last_seen`) khi người dùng ngắt kết nối tất cả phiên làm việc.

### 3. Quản lý Kết bạn & Chống Spam
- Tìm kiếm người dùng theo tên hiển thị hoặc `username` kèm trạng thái quan hệ hiện tại.
- Gửi lời mời kết bạn, chấp nhận, từ chối hoặc **thu hồi lời mời đã gửi** (`PENDING`).
- Cho phép gửi lại lời mời sau khi bị từ chối nhưng kiểm soát chống làm phiền với giới hạn **tối đa 5 lời mời/ngày trên mỗi cặp người dùng** thông qua bảng `friend_request_logs`.
- **Hủy kết bạn (`Unfriend`)**: Đưa hai tài khoản về trạng thái chưa kết bạn, khóa gửi tin nhắn mới trong cuộc trò chuyện 1-1 cho đến khi kết bạn lại, đồng thời giữ nguyên lịch sử hội thoại cũ.

### 4. Trò chuyện Thời gian thực 1-1 & Quản trị Nhóm Nâng cao (`PRIVATE` & `GROUP`)
- Nhắn tin độ trễ thấp qua **STOMP WebSocket** (`/ws` dùng SockJS cho trình duyệt Web và `/ws-native` dùng Raw WebSocket cho ứng dụng di động).
- **Hệ thống phân quyền 3 cấp trong nhóm**:
  - **Trưởng nhóm (`ADMIN`)**: Bổ nhiệm / gỡ **Phó nhóm**, **chuyển quyền Trưởng nhóm** cho thành viên khác, chuyển đổi chế độ nhóm **Công khai / Riêng tư**, làm mới link mời, duyệt yêu cầu tham gia và giải tán nhóm.
  - **Phó nhóm (`DEPUTY`)**: Xác thực (duyệt / từ chối) yêu cầu tham gia nhóm riêng tư và quản lý chia sẻ / làm mới liên kết mời nhóm.
  - **Thành viên (`MEMBER`)**: Nhắn tin, xem danh sách thành viên và chia sẻ liên kết mời bạn bè.
- **Hai chế độ nhóm & hai dạng liên kết mời (`/join/:inviteCode`)**:
  - **Nhóm công khai (`PUBLIC`)**: Người dùng mở liên kết mời có thể bấm tham gia trực tiếp vào cuộc trò chuyện.
  - **Nhóm riêng tư (`PRIVATE`)**: Người dùng mở liên kết mời sẽ gửi yêu cầu chờ **Trưởng nhóm** hoặc **Phó nhóm** xác thực trước khi được thêm vào nhóm.
- Theo dõi số tin nhắn chưa đọc và đánh dấu mốc đọc tin nhắn (`last_read_message_id`).

### 5. Xóa Tin nhắn Linh hoạt & Đa phương tiện
- Hỗ trợ chọn **1 dòng tin nhắn** hoặc **chọn nhiều dòng tin nhắn cùng lúc** để xóa theo 2 phạm vi:
  - **Xóa ở phía tôi (`FOR_ME`)**: Ẩn tin nhắn riêng với tài khoản hiện tại (`hidden_messages`), không ảnh hưởng tới người khác.
  - **Thu hồi với mọi người (`FOR_EVERYONE`)**: Xóa vĩnh viễn tin nhắn của chính mình (hoặc do `ADMIN` nhóm thực hiện) và đồng bộ thời gian thực tới mọi thiết bị đang mở.
- Tải lên và hiển thị trực tiếp **hình ảnh** (bao gồm tự động xử lý ảnh `HEIC/HEIF` từ thiết bị di động), **video**, **tệp đính kèm** tối đa `50MB`, nhận diện liên kết URL và bộ biểu tượng cảm xúc `emoji-mart`.
- Giao diện Web thích ứng đa kích thước màn hình (Desktop / Tablet / Mobile) cùng chế độ giao diện **Sáng (`Light`) / Tối (`Dark`)**.

---

## Kiến trúc Hệ thống & Công nghệ

```mermaid
flowchart LR
    subgraph Clients["Thiết bị Người dùng"]
        Web["Web App (Angular 22 SPA)<br/>SockJS + STOMP (/ws)"]
        Android["Android App (Kotlin Compose)<br/>Raw WebSocket (/ws-native)"]
        iOS["iOS App (SwiftUI iOS 18+)<br/>Raw WebSocket (/ws-native)"]
    end

    subgraph Edge["Tầng Phân phối & Reverse Proxy"]
        CF["Cloudflare DNS / TLS"]
        Nginx["VPS Nginx<br/>chat-bln.fishu.io.vn"]
    end

    subgraph Core["Máy chủ Ứng dụng (Tailscale Mesh)"]
        SPA["Node Production SPA Server<br/>serve-prod.mjs (:4200)"]
        API["Spring Boot 4.1.2 Backend<br/>REST API + STOMP Broker (:8088)"]
        DB[("MariaDB / MySQL<br/>Database: chat_bln")]
        FS[("Lưu trữ Tệp đính kèm<br/>backend/uploads/")]
    end

    Web & Android & iOS --> CF --> Nginx
    Nginx -->|"/"| SPA
    Nginx -->|"/api/*, /uploads/*, /ws, /ws-native"| API
    API --> DB
    API --> FS
```

### Công nghệ sử dụng

| Phân hệ | Công nghệ & Thư viện |
| :--- | :--- |
| **Backend** | Java 21, Spring Boot 4.1.2 (`WebMVC`, `Security`, `Data JPA`, `Validation`, `WebSocket`), JJWT `0.12.6`, Hibernate / MySQL Connector-J |
| **Frontend Web** | Angular `22.2` (Standalone Components, `OnPush`, Lazy Routes), TypeScript `6.0`, RxJS `7.8`, **Quiet Signal Design System** (Zero-Bootstrap CSS Tokens + Inline SVG Icons, WCAG 2.2 AA), `stompjs` + `sockjs-client`, Dynamic `emoji-mart`, Vitest `5.0` + `axe-core` |
| **Cơ sở dữ liệu** | MariaDB `10.6 / 11.4+` hoặc MySQL `8.0+` (`InnoDB`, bảng mã `utf8mb4_unicode_ci`) |
| **Hạ tầng Triển khai** | Node.js SPA Server (`serve-prod.mjs` nén `Brotli` / `Gzip` + OWASP Security Headers), Nginx Reverse Proxy, Certbot SSL, Cloudflare & Tailscale |

---

## Cấu trúc Thư mục

```text
chat-bln/
├── backend/                              # Dịch vụ Backend Java 21 + Spring Boot 4.1.2
│   ├── src/main/java/nhom3/chatbln/
│   │   ├── config/                       # Cấu hình Security, CORS, JWT Filter, WebSocket & Presence Listener
│   │   ├── controller/                   # Các tầng REST API Controller (Auth, User, Friendship, Conversation, Message, Upload, Health)
│   │   ├── dto/                          # Các lớp Request / Response DTO & sự kiện WebSocket
│   │   ├── entity/                       # Thực thể JPA ánh xạ 8 bảng cơ sở dữ liệu
│   │   ├── enums/                        # Định nghĩa trạng thái (PresenceStatus, FriendshipStatus, ConversationType, GroupVisibility...)
│   │   ├── exception/                    # Xử lý ngoại lệ tập trung (GlobalExceptionHandler)
│   │   ├── repository/                   # Spring Data JPA Repositories & truy vấn tối ưu
│   │   └── service/                      # Xử lý nghiệp vụ cốt lõi và phát sự kiện STOMP
│   ├── src/main/resources/
│   │   └── application.properties.example # Mẫu cấu hình kết nối DB, cổng dịch vụ, JWT & giới hạn Upload
│   └── pom.xml
├── frontend/                             # Ứng dụng Web SPA Angular 22
│   ├── src/app/                          # Các Component giao diện, Services, Guards, Interceptors & Models
│   ├── public/                           # Tài nguyên tĩnh, biểu tượng ứng dụng & ảnh đại diện mặc định
│   ├── serve-prod.mjs                    # Máy chủ Node.js chạy bản build Production kèm proxy /api & /uploads
│   └── package.json
├── database/                             # Thiết kế Cơ sở dữ liệu & Sơ đồ quan hệ thực thể
│   ├── erd/
│   │   ├── erd_chat_bln.svg              # Sơ đồ ERD trực quan (Vector SVG) cho toàn bộ 8 bảng
│   │   └── README.md                     # Đặc tả chi tiết bảng, khóa ngoại, chỉ mục (Indexes) & ràng buộc
│   └── scripts/
│       ├── db.sql                        # Kịch bản khởi tạo toàn bộ 8 bảng chuẩn hóa kèm dữ liệu mẫu
│       └── schema_private_chat.sql       # Kịch bản rút gọn phục vụ kiểm thử chat 1-1
├── deploy/
│   └── nginx/
│       └── chat-bln.conf                 # Cấu hình Nginx Reverse Proxy thực tế cho tên miền chat-bln.fishu.io.vn
├── PRODUCT.md                            # Định hướng sản phẩm đa nền tảng (Web / iOS / Android)
├── DESIGN.md                             # Đặc tả Design System tối giản "Quiet Signal" & chuẩn WCAG 2.2 AA
└── documents/                            # Tài liệu báo cáo, sơ đồ UML và kịch bản kiểm thử
```

---

## Thiết kế Cơ sở dữ liệu & Sơ đồ ERD

Cơ sở dữ liệu `chat_bln` gồm **8 bảng chuẩn hóa**, hỗ trợ đầy đủ tiếng Việt và biểu tượng cảm xúc (`utf8mb4_unicode_ci`). Tài liệu phân tích chi tiết các chỉ mục và ràng buộc được đặt tại [`database/erd/README.md`](./database/erd/README.md).

![Sơ đồ ERD Chat BLN](./database/erd/erd_chat_bln.svg)

| # | Tên bảng | Vai trò nghiệp vụ |
| :---: | :--- | :--- |
| 1 | `users` | Lưu thông tin tài khoản, mật khẩu `BCrypt`, hồ sơ cá nhân và trạng thái hiện diện (`is_online`, `presence_status`, `last_seen`). |
| 2 | `friendships` | Quản lý trạng thái quan hệ bạn bè (`PENDING`, `ACCEPTED`, `REJECTED`); xóa bản ghi khi hủy kết bạn để cho phép kết bạn lại. |
| 3 | `friend_request_logs` | Nhật ký các lượt gửi lời mời kết bạn theo thời gian thực để giới hạn **tối đa 5 lời mời/ngày/cặp người dùng**. |
| 4 | `conversations` | Định danh phòng trò chuyện cá nhân (`PRIVATE`) hoặc nhóm (`GROUP`), kèm chế độ nhóm (`PUBLIC` / `PRIVATE`) và mã link mời `invite_code`. |
| 5 | `conversation_members` | Liên kết thành viên vào cuộc trò chuyện kèm vai trò **Trưởng nhóm (`ADMIN`)**, **Phó nhóm (`DEPUTY`)**, **Thành viên (`MEMBER`)** và `last_read_message_id`. |
| 6 | `messages` | Lưu nội dung tin nhắn văn bản và siêu dữ liệu tệp đính kèm (`IMAGE`, `VIDEO`, `FILE`, `LINK`). |
| 7 | `hidden_messages` | Đánh dấu các tin nhắn mà từng người dùng chọn **Xóa ở phía tôi (`FOR_ME`)**. |
| 8 | `group_join_requests` | Lưu yêu cầu xin vào nhóm riêng tư qua link mời (`PENDING`, `APPROVED`, `REJECTED`), được xác thực bởi `ADMIN` hoặc `DEPUTY`. |

---

## Tài liệu REST API & Kênh WebSocket

### 1. Các nhóm REST API chính

Tất cả các đường dẫn nghiệp vụ (trừ `/api/auth/**`, `/api/health` và tài nguyên `/uploads/**`) yêu cầu tiêu đề xác thực `Authorization: Bearer <JWT_TOKEN>`.

| Nhóm | Phương thức & Đường dẫn | Chức năng |
| :--- | :--- | :--- |
| **Health** | `GET /api/health` | Kiểm tra trạng thái sẵn sàng của dịch vụ Backend |
| **Auth** | `POST /api/auth/register` | Đăng ký tài khoản mới và cấp JWT token |
| | `POST /api/auth/login` | Đăng nhập và đồng bộ trạng thái trực tuyến |
| | `POST /api/auth/logout` | Đăng xuất phiên hiện tại |
| | `POST /api/auth/forgot-password/request` | Yêu cầu cấp mã OTP khôi phục mật khẩu |
| | `POST /api/auth/forgot-password/verify` | Xác minh mã OTP 6 chữ số |
| | `POST /api/auth/forgot-password/reset` | Đặt lại mật khẩu mới sau khi xác thực OTP |
| **Users** | `GET /api/users/me` | Lấy thông tin hồ sơ của tài khoản đang đăng nhập |
| | `PUT /api/users/me` | Cập nhật thông tin hồ sơ & ảnh đại diện |
| | `PUT /api/users/me/presence` | Đổi trạng thái hoạt động (`ONLINE`, `IDLE`, `SLEEP`, `DND`, `OFFLINE`) |
| | `GET /api/users/search?q=...` | Tìm kiếm người dùng theo họ tên hoặc `username` |
| **Friends** | `GET /api/friends` | Danh sách bạn bè đã kết nối (`ACCEPTED`) |
| | `GET /api/friends/requests/received` | Danh sách lời mời kết bạn đang chờ duyệt |
| | `GET /api/friends/requests/sent` | Danh sách lời mời kết bạn đã gửi đi |
| | `POST /api/friends/request` | Gửi lời mời kết bạn mới (kiểm tra giới hạn ≤ 5 lần/ngày) |
| | `PUT /api/friends/{id}/accept` | Chấp nhận lời mời kết bạn |
| | `PUT /api/friends/{id}/reject` | Từ chối lời mời kết bạn |
| | `DELETE /api/friends/requests/{id}` | Thu hồi lời mời kết bạn đã gửi |
| | `DELETE /api/friends/{targetUserId}` | Hủy kết bạn với người dùng chỉ định |
| **Conversations** | `GET /api/conversations` | Lấy danh sách toàn bộ hội thoại 1-1 và nhóm của người dùng |
| | `POST /api/conversations/private` | Mở hoặc khởi tạo cuộc trò chuyện 1-1 với bạn bè |
| | `POST /api/conversations/group` | Tạo nhóm trò chuyện mới (`PUBLIC` hoặc `PRIVATE`, người tạo là `ADMIN`) |
| | `GET /api/conversations/{id}/members` | Xem danh sách thành viên nhóm kèm vai trò (`ADMIN`, `DEPUTY`, `MEMBER`) |
| | `PUT /api/conversations/{id}/visibility` | Đổi chế độ nhóm Công khai / Riêng tư (yêu cầu `ADMIN`) |
| | `POST /api/conversations/{id}/invite-code/regenerate` | Làm mới liên kết mời tham gia nhóm (`ADMIN` hoặc `DEPUTY`) |
| | `PUT /api/conversations/{id}/members/{uid}/role` | Bổ nhiệm hoặc gỡ vai trò Phó nhóm (`DEPUTY` / `MEMBER`, yêu cầu `ADMIN`) |
| | `PUT /api/conversations/{id}/leader` | Chuyển quyền Trưởng nhóm cho thành viên khác (yêu cầu `ADMIN`) |
| | `GET /api/conversations/invite/{inviteCode}` | Xem trước thông tin nhóm từ liên kết / mã mời |
| | `POST /api/conversations/join/{inviteCode}` | Tham gia ngay (nhóm `PUBLIC`) hoặc gửi yêu cầu duyệt (nhóm `PRIVATE`) |
| | `GET /api/conversations/{id}/join-requests` | Danh sách yêu cầu tham gia nhóm riêng đang chờ (`ADMIN` / `DEPUTY`) |
| | `PUT /api/conversations/{id}/join-requests/{reqId}/approve` | Phê duyệt yêu cầu tham gia nhóm riêng (`ADMIN` / `DEPUTY`) |
| | `PUT /api/conversations/{id}/join-requests/{reqId}/reject` | Từ chối yêu cầu tham gia nhóm riêng (`ADMIN` / `DEPUTY`) |
| | `DELETE /api/conversations/{id}` | Giải tán nhóm (`ADMIN`) hoặc rời khỏi nhóm (`DEPUTY` / `MEMBER`) |
| **Messages** | `GET /api/conversations/{id}/messages` | Tải lịch sử tin nhắn (tự động lọc các tin đã ẩn `FOR_ME`) |
| | `POST /api/conversations/{id}/messages` | Gửi tin nhắn văn bản hoặc đính kèm phương tiện |
| | `POST /api/conversations/{id}/messages/delete` | Xóa một hoặc nhiều tin nhắn (`FOR_ME` / `FOR_EVERYONE`) |
| | `DELETE /api/conversations/{id}/messages/{msgId}` | Thu hồi nhanh một tin nhắn đơn lẻ |
| **Uploads** | `POST /api/uploads` | Tải lên ảnh đại diện, ảnh chat, video hoặc tệp đính kèm (`multipart/form-data`, ≤ 50MB) |

### 2. Đầu cuối & Kênh STOMP WebSocket

| Kênh / Endpoint | Vai trò |
| :--- | :--- |
| `/ws` | Endpoint kết nối WebSocket kèm fallback **SockJS** dành cho trình duyệt Web |
| `/ws-native` | Endpoint **Raw STOMP WebSocket** dành cho ứng dụng Android & iOS Native |
| `/topic/presence` | Phát đồng bộ sự kiện thay đổi trạng thái hoạt động (`PresenceEvent`) toàn hệ thống |
| `/topic/conversations/{conversationId}` | Phát tin nhắn mới thời gian thực tới các thành viên đang mở phòng chat |
| `/topic/users/{username}` | Cập nhật danh sách hội thoại bên thanh điều hướng khi có tin nhắn mới |
| `/topic/users/{username}/deletions` | Đồng bộ tức thì sự kiện xóa / thu hồi tin nhắn trên mọi thiết bị của người dùng |
| `/topic/friendships/{username}` | Đồng bộ thời gian thực lời mời kết bạn, hủy kết bạn, tạo mới hoặc giải tán nhóm |

---

## Hướng dẫn Cài đặt & Chạy Dự án Cục bộ (Local)

### Yêu cầu môi trường
- **JDK**: `21` trở lên
- **Maven**: `3.9+` (hoặc sử dụng sẵn `./mvnw` đi kèm trong `backend/`)
- **Node.js**: `20.x` hoặc `22.x+` và `npm 10+`
- **Database**: **MariaDB `10.6+`** hoặc **MySQL `8.0+`**

### Bước 1: Khởi tạo Cơ sở dữ liệu

Chạy kịch bản SQL chính để tạo database `chat_bln`, toàn bộ 8 bảng và nạp dữ liệu mẫu:

```bash
mysql -u root -p < database/scripts/db.sql
```

> **Tài khoản mẫu có sẵn sau khi nạp `db.sql`** (mật khẩu chung cho cả 4 tài khoản: `123456`):
> - `son_tv1` — Nguyễn Giang Sơn
> - `duc_tv2` — Đức
> - `hieu_tv3` — Hiếu
> - `luong_tv4` — Lương

### Bước 2: Cấu hình & Chạy Backend (Spring Boot)

Sao chép tệp cấu hình mẫu và điền thông tin kết nối MariaDB/MySQL cùng khóa bí mật JWT (độ dài tối thiểu 256-bit Base64):

```bash
cd backend
cp src/main/resources/application.properties.example src/main/resources/application.properties
```

Cập nhật các thông số trong `backend/src/main/resources/application.properties` (hoặc truyền qua biến môi trường `DB_HOST`, `DB_PORT`, `DB_USER`, `DB_PASSWORD`, `SERVER_PORT`, `JWT_SECRET`), sau đó khởi chạy dịch vụ:

```bash
./mvnw spring-boot:run
```

- Backend lắng nghe mặc định tại: `http://localhost:8088`
- Kiểm tra nhanh trạng thái dịch vụ: `curl http://localhost:8088/api/health`

### Bước 3: Cài đặt & Chạy Frontend (Angular)

#### Chế độ Phát triển (Development)
```bash
cd frontend
npm install
npm start
```
Truy cập giao diện tại `http://localhost:4200`.

#### Chế độ Đóng gói Production SPA
```bash
cd frontend
npm install
npm run build
node serve-prod.mjs
```
Máy chủ `serve-prod.mjs` phục vụ gói tĩnh đã tối ưu tại `dist/chat-frontend/browser` trên cổng `4200`, hỗ trợ điều hướng SPA fallback và tự động chuyển tiếp các yêu cầu `/api/*`, `/uploads/*` sang Backend (`127.0.0.1:8088`).

---

## Triển khai Môi trường Production (Nginx Reverse Proxy)

Dự án cung cấp sẵn cấu hình mẫu tại [`deploy/nginx/chat-bln.conf`](./deploy/nginx/chat-bln.conf), được thiết kế để chạy độc lập trong `/etc/nginx/conf.d/` mà không xung đột biến với các dịch vụ khác trên cùng máy chủ:

1. Sao chép tệp cấu hình vào `/etc/nginx/conf.d/chat-bln.conf` và điều chỉnh địa chỉ upstream tương ứng với IP máy chủ chạy Frontend (`:4200`) và Backend (`:8088`).
2. Kiểm tra cú pháp và nạp lại Nginx:
   ```bash
   sudo nginx -t && sudo systemctl reload nginx
   ```
3. Cấp chứng chỉ HTTPS tự động qua Certbot:
   ```bash
   sudo certbot --nginx -d chat-bln.fishu.io.vn
   ```

---

## Thành viên Thực hiện — Nhóm 3

| Mã TV | Thành viên | Vai trò chính |
| :---: | :--- | :--- |
| **TV1** | **Nguyễn Giang Sơn** *(Nhóm trưởng)* | Kiến trúc hệ thống, Backend Spring Boot, Bảo mật JWT, STOMP WebSocket, Triển khai hạ tầng & Ứng dụng di động |
| **TV2** | **Đức** | Thiết kế Cơ sở dữ liệu (`db.sql`), Sơ đồ ERD, Thực thể JPA & Xây dựng RESTful API nghiệp vụ |
| **TV3** | **Hiếu** | Phát triển giao diện Frontend Angular SPA, Tích hợp Realtime WebSocket & Tối ưu trải nghiệm UI/UX |
| **TV4** | **Lương** | Kiểm thử tích hợp toàn hệ thống (QA), Kiểm thử đa thiết bị & Tài liệu đặc tả dự án |
