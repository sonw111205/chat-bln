# Chat BLN Design System — Quiet Signal

Hệ thống thiết kế tối giản, tập trung vào tốc độ đọc, độ tương phản chuẩn **WCAG 2.2 AA** và hiệu năng hiển thị trên Web (Angular 22), iOS (SwiftUI HIG) và Android (Material Design 3).

## 1. Triết lý Thị giác

- **Tonal Precision, Zero Chrome**: Phân tách vùng chức năng bằng nền trung tính 3 lớp và đường viền mảnh `1px` thay vì đổ bóng nặng, chuyển màu (gradient) hay hiệu ứng mờ kính (`backdrop-filter`) dư thừa.
- **Single Workhorse Sans**: Sử dụng hệ chữ không chân hiện đại (`Inter` / `SF Pro` / `Roboto`) đồng nhất cho cả tiêu đề, nhãn điều khiển và nội dung tin nhắn; `tabular-nums` và `monospace` dành riêng cho thời gian, dung lượng tệp, mã OTP và mã mời nhóm.
- **Redundant Status Cues**: Mọi trạng thái hiện diện (`ONLINE`, `IDLE`, `SLEEP`, `DND`, `OFFLINE`) và thông báo hệ thống đều kết hợp màu sắc với ký hiệu hình học hoặc nhãn văn bản rõ nghĩa (đáp ứng WCAG 1.4.1).

## 2. Hệ thống Màu sắc (Design Tokens)

| Token | Light Mode | Dark Mode | Tỷ lệ tương phản / Vai trò |
| :--- | :--- | :--- | :--- |
| `--bg-canvas` | `#F8FAFC` | `#090D16` | Nền tổng thể không gian làm việc |
| `--bg-surface` | `#FFFFFF` | `#0F1623` | Bề mặt chính (danh sách, khung hội thoại, hộp thoại) |
| `--bg-subtle` | `#F1F5F9` | `#162032` | Bề mặt phụ (thanh điều hướng, ô nhập liệu, bong bóng nhận) |
| `--bg-hover` | `#E2E8F0` | `#1E293B` | Phản hồi di chuột / lựa chọn phụ |
| `--text-primary` | `#090D16` | `#F8FAFC` | Văn bản chính (`>= 18:1`) |
| `--text-secondary` | `#334155` | `#CBD5E1` | Văn bản phụ, mô tả (`>= 10:1`) |
| `--text-muted` | `#475569` | `#94A3B8` | Thời gian, nhãn phụ (`>= 5.5:1` — vượt chuẩn AA 4.5:1) |
| `--border-subtle` | `#E2E8F0` | `#1E293B` | Đường chia khung bố cục `1px` |
| `--border-strong` | `#94A3B8` | `#475569` | Viền ô nhập liệu & nút tương tác (`>= 3.0:1` WCAG 1.4.11) |
| `--accent` | `#0F52BA` | `#2563EB` | Nút hành động chính & bong bóng tin nhắn gửi đi (chữ `#FFFFFF` `>= 5.15:1`) |
| `--accent-text` | `#0F52BA` | `#60A5FA` | Liên kết, trạng thái đang chọn (`>= 7.1:1`) |
| `--accent-soft` | `#EFF6FF` | `#172554` | Nền mục hội thoại đang mở |
| `--status-online` | `#15803D` | `#22C55E` | Trực tuyến / Thành công |
| `--status-idle` | `#B45309` | `#F59E0B` | Tạm vắng / Chờ duyệt |
| `--status-sleep` | `#6D28D9` | `#A78BFA` | Chế độ ngủ |
| `--status-danger` | `#B91C1C` | `#F87171` | Không làm phiền / Lỗi / Hành động xóa |

## 3. Thang Chữ, Khoảng cách & Bo góc

- **Typography Scale**:
  - `12px` (`0.75rem`): Nhãn vai trò, mốc giờ, bộ đếm
  - `13px` (`0.8125rem`): Phụ đề danh sách, chú thích biểu mẫu
  - `15px` (`0.9375rem`): Nội dung tin nhắn, tên hội thoại, ô nhập (`16px` trên màn hình `< 768px`)
  - `17px` (`1.0625rem`): Tiêu đề phòng trò chuyện, tiêu đề hộp thoại
  - `20px` (`1.25rem`): Tiêu đề cột điều hướng
  - `24px` (`1.5rem`): Tiêu đề màn hình xác thực
- **Spacing Rhythm (`4px` base)**: `4px`, `8px`, `12px`, `16px`, `20px`, `24px`, `32px`.
- **Corner Radius**: `6px` (nhãn/badge), `8px` (nút, ô nhập, mục danh sách), `12px` (bong bóng chat, thẻ nội dung), `16px` (cửa sổ hộp thoại).
- **Motion Grammar**: Chỉ dùng `transform` và `opacity` với `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)` trong `120ms–180ms`; phản hồi nhấn `scale(0.98)`; tắt toàn bộ dịch chuyển khi bật `prefers-reduced-motion: reduce`.

## 4. Thích ứng Đa Nền tảng

- **Web (Angular 22)**: Bố cục 3 vùng linh hoạt (`Navigation Rail 68px` + `List Pane 312px` + `Conversation Stage` + `Collapsible Details Drawer 320px`), tự động thu gọn về ngăn xếp đơn kèm thanh điều hướng đáy trên Mobile (`< 768px`) và chịu được độ rộng `320px` / zoom `200%`.
- **iOS (SwiftUI, iOS 18+)**: `TabView` / `NavigationStack` chuẩn HIG, Large Title tự thu gọn, `Form` `.insetGrouped`, SF Symbols đồng bộ Dynamic Type, vùng chạm tối thiểu `44×44 pt`.
- **Android (Jetpack Compose, Material 3)**: Edge-to-edge `WindowInsets`, hỗ trợ Dynamic Color (Android 12+), tự động chuyển đổi `NavigationBar` (`< 600dp`) sang `NavigationRail` (`>= 600dp`), vùng chạm tối thiểu `48×48 dp`.

## 5. Nhận diện Thương hiệu — B-Dialogue & Hệ thống Icon

- **Logo chính (`B-Dialogue`, thiết kế bằng `logo-design`, `100/100` `svg_audit.py`)**: Chữ **B** (BLN) hình học phẳng tuyệt đối (không gradient) gồm trục dọc vững và 2 bầu hội thoại đối hướng tách bởi khe âm chữ thập `18px`, trên nền squircle Precision Sapphire `#0F52BA` (`#FFFFFF` + `#BAE6FD`). Xem chi tiết tại [BRAND-GUIDELINES.md](docs/brand/BRAND-GUIDELINES.md).
- **Triển khai đa nền tảng**:
  - **Brand Kit Master**: [`docs/brand/chatbln-symbol-color.svg`](docs/brand/chatbln-symbol-color.svg), [`docs/brand/chatbln-app-icon.svg`](docs/brand/chatbln-app-icon.svg) và bộ biến thể [`docs/brand/variants/`](docs/brand/variants/).
  - **Web**: [`frontend/public/logo.svg`](frontend/public/logo.svg), [`frontend/public/favicon.ico`](frontend/public/favicon.ico) + hệ thống icon nét `1.75px` bo tròn trong [`frontend/src/app/components/ui/icon.ts`](frontend/src/app/components/ui/icon.ts).
  - **iOS**: `AppIcon-Light.png`, `AppIcon-Dark.png`, `AppIcon-Tinted.png` (`1024×1024` RGB phẳng cho iOS 18+) và vector `ChatBLNBrandMark` (`Canvas`) trong `AppSettings.swift`.
  - **Android**: Adaptive Icon (`ic_launcher_background.xml` phẳng `#0F52BA`, `ic_launcher_foreground.xml` trong safe zone `66dp`), Android 13+ Monochrome Themed Icon (`ic_launcher_monochrome.xml`) và vector `QuietSignalBrandMark` (`Canvas`).
