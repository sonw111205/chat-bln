# Database — Chat BLN

Cơ sở dữ liệu MySQL cho hệ thống Chat BLN.

## Cấu trúc thư mục

```
database/
├── README.md               ← File này
├── erd/
│   ├── README.md           ← Tài liệu & sơ đồ ERD (Mermaid + giải thích quan hệ)
│   └── erd_chat_bln.svg    ← Ảnh sơ đồ ERD vector toàn bộ 5 bảng
└── scripts/
    ├── README.md           ← Hướng dẫn chạy SQL scripts
    ├── db.sql              ← Schema chính (TV1) — DDL + sample data đầy đủ 5 bảng
    └── schema_private_chat.sql  ← Schema tách riêng cho dev/test chat 1-1 (TV2)
```

## Yêu cầu

- **MySQL** 8.0 / 8.4+ hoặc **MariaDB** 10.6 / 11.4+
- Character set: `utf8mb4` — hỗ trợ emoji, tiếng Việt đầy đủ
- Collation: `utf8mb4_unicode_ci`

## Cách sử dụng nhanh

```bash
# Tạo DB + toàn bộ bảng + dữ liệu mẫu
mysql -u root -p < scripts/db.sql
```

## Phụ trách

| Thành viên | Vai trò |
|-----------|---------|
| TV2 — Đức | Thiết kế schema gốc (`db.sql`), Auth, WebSocket, Entities, REST API nghiệp vụ, ERD |
