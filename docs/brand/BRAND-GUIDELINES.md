# Chat BLN — Brand & Logo Guidelines (`B-Dialogue`)

## 1. Logo Concept
**B-Dialogue** kết hợp chữ **B** (BLN) hình học trên lưới `256×256` với hai bầu hội thoại xếp tầng có mỏ neo đối hướng, ngăn cách bằng khe âm chữ thập `18px`. Biểu tượng giữ hình khối phẳng tuyệt đối (không gradient, không bóng đổ) để đọc sắc nét từ `16px` favicon đến `1024px` App Store và chế độ đơn sắc Android 13+.

## 2. Colour Palette (Flat Master)
| Role | Hex | RGB | Usage |
| :--- | :--- | :--- | :--- |
| **Precision Sapphire (Primary)** | `#0F52BA` | `15, 82, 186` | Nền App Icon Light, trục B & bầu dưới trên nền sáng (`7.54:1` với `#FFFFFF`) |
| **Signal Sky (Light Accent)** | `#BAE6FD` | `186, 230, 253` | Bầu hội thoại trên nền `#0F52BA` (`5.86:1`) |
| **Electric Blue (Standalone Accent)** | `#3B82F6` | `59, 130, 246` | Bầu hội thoại trên bản symbol không nền |
| **Obsidian Navy (Dark Tile)** | `#0F172A` | `15, 23, 42` | Nền iOS 18 Dark App Icon (kết hợp `#F8FAFC` + `#60A5FA`) |
| **Pure Ink / Reversed** | `#111111` / `#FFFFFF` | — | Bản 1 màu in ấn, đảo màu nền tối, Android Monochrome |

## 3. Clear Space & Minimum Size
- **Clear space**: tối thiểu bằng bề rộng trục dọc (`1×` spine width = `52/256 ≈ 20%` chiều cao biểu tượng) ở cả 4 phía.
- **Minimum size**: `16×16 px` cho favicon web, `24×24 px` cho UI icon, `44×44 pt` / `48×48 dp` cho vùng chạm di động.

## 4. Production Assets
- Master standalone color: `docs/brand/chatbln-symbol-color.svg`
- App Icon master tile: `docs/brand/chatbln-app-icon.svg`
- Exported variants (`black`, `white`, `mono`, `square`, `favicon`, `app-icon`): `docs/brand/variants/`
- Web production: `frontend/public/logo.svg`, `frontend/public/favicon.ico`, `frontend/src/app/components/ui/icon.ts` (`brand`)
- iOS native: `AppIcon-Light.png`, `AppIcon-Dark.png`, `AppIcon-Tinted.png` (`1024×1024`) + `ChatBLNBrandMark` (`AppSettings.swift`)
- Android native: `ic_launcher_background.xml`, `ic_launcher_foreground.xml`, `ic_launcher_monochrome.xml` + `QuietSignalBrandMark` (`QuietSignalComponents.kt`)

## 5. Do Not
- Không kéo dãn sai tỷ lệ khung hình, không xoay góc biểu tượng.
- Không thêm gradient, viền ngoài (outline stroke), hiệu ứng bóng mờ (drop shadow) hay chữ chồng lên biểu tượng.
- Không đổi màu bầu hội thoại sang cặp màu có độ tương phản dưới chuẩn WCAG 2.2 AA (`4.5:1`).

## 6. Default Avatars (User & Group)
- **Default User Avatar (`default-avatar.svg` + 7 preset màu `avatar-blue/green/purple/teal/amber/rose/slate.svg`, `100/100` `svg_audit.py`)**: Hình tròn đồng tâm `128×128` với dáng người hình học capsule nổi trọn bên trong vòng tròn (không bị cắt cụt ở đáy), 2 tông màu đồng bộ `B-Dialogue` (`#0F52BA` + `#3B82F6` trên nền `#E6EFFC` Light / `#F8FAFC` + `#60A5FA` trên nền `#172554` Dark).
- **Default Group Avatar (`group-avatar.svg`, `100/100` `svg_audit.py`)**: Hai dáng thành viên lồng nhau tách biệt bằng khe âm đồng tâm `5px` (`#0F52BA` phía trước + `#3B82F6` phía sau trên nền `#DBEAFE` Light / `#F8FAFC` + `#60A5FA` trên nền `#172554` Dark).
- Đồng bộ pixel-for-pixel qua SVG trên Web (`frontend/public/avatars/`, bản gốc lưu tại `docs/brand/avatars/`) và native vector `Canvas` trên iOS (`AvatarView.swift`) + Android (`AvatarView.kt`).
