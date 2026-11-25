-- =====================================================
-- CHAT BLN — BƯỚC 1: SCHEMA CHO CHAT RIÊNG (PRIVATE)
-- Tác giả: Đức (TV2)
-- Tương thích: MySQL 8.0+ / MariaDB 10.6+
--
-- Ghi chú: File này KHÔNG thay thế db.sql gốc của TV1.
-- Đây là bản tách riêng 3 bảng lõi phục vụ chat 1-1
-- để TV2 dev & test độc lập. Production dùng db.sql gốc.
-- =====================================================

CREATE DATABASE IF NOT EXISTS chat_bln
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE chat_bln;

-- =====================================================
-- 1. USERS (giữ nguyên định nghĩa TV1)
-- =====================================================

CREATE TABLE IF NOT EXISTS users (
    id          BIGINT       AUTO_INCREMENT PRIMARY KEY,

    username    VARCHAR(50)  NOT NULL,
    password    VARCHAR(255) NOT NULL,
    full_name   VARCHAR(100) NOT NULL,
    email       VARCHAR(120) DEFAULT NULL,
    phone       VARCHAR(20)  DEFAULT NULL,
    gender      VARCHAR(20)  DEFAULT 'Khác',
    dob         DATE         DEFAULT NULL,
    bio         VARCHAR(300) DEFAULT NULL,
    avatar_url  MEDIUMTEXT   DEFAULT NULL,

    is_online   BOOLEAN      NOT NULL DEFAULT FALSE,
    last_seen   DATETIME(3)  DEFAULT NULL,

    created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT uq_users_username UNIQUE (username),

    INDEX idx_users_email     (email),
    INDEX idx_users_full_name (full_name),
    INDEX idx_users_online    (is_online)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 2. CONVERSATIONS (giữ nguyên định nghĩa TV1)
--    Chat riêng: type='PRIVATE', name IS NULL
-- =====================================================

CREATE TABLE IF NOT EXISTS conversations (
    id          BIGINT       AUTO_INCREMENT PRIMARY KEY,

    name        VARCHAR(100) DEFAULT NULL,
    type        VARCHAR(20)  NOT NULL,

    created_by  BIGINT       DEFAULT NULL,

    created_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at  DATETIME(3)  NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
                ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_conv_creator
        FOREIGN KEY (created_by) REFERENCES users(id) ON DELETE SET NULL,

    CONSTRAINT chk_conv_type
        CHECK (type IN ('PRIVATE', 'GROUP')),

    CONSTRAINT chk_conv_name
        CHECK (
            (type = 'PRIVATE' AND name IS NULL)
            OR
            (type = 'GROUP'   AND name IS NOT NULL)
        ),

    INDEX idx_conv_created_by (created_by),
    INDEX idx_conv_type       (type)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 3. CONVERSATION_MEMBERS
--    Dùng để tra cứu 2 user thuộc cuộc hội thoại PRIVATE
-- =====================================================

CREATE TABLE IF NOT EXISTS conversation_members (
    id                    BIGINT      AUTO_INCREMENT PRIMARY KEY,

    conversation_id       BIGINT      NOT NULL,
    user_id               BIGINT      NOT NULL,

    role                  VARCHAR(20) NOT NULL DEFAULT 'MEMBER',

    last_read_message_id  BIGINT      DEFAULT NULL,

    joined_at             DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_cm_conv
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,

    CONSTRAINT fk_cm_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,

    CONSTRAINT uq_conv_member
        UNIQUE (conversation_id, user_id),

    CONSTRAINT chk_cm_role
        CHECK (role IN ('ADMIN', 'MEMBER')),

    INDEX idx_cm_user      (user_id),
    INDEX idx_cm_last_read (last_read_message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 4. MESSAGES
--    Index chính: (conversation_id, created_at, id)
--    → Tối ưu query "lấy tin nhắn theo conversation, sắp theo thời gian"
-- =====================================================

CREATE TABLE IF NOT EXISTS messages (
    id                BIGINT  AUTO_INCREMENT PRIMARY KEY,

    conversation_id   BIGINT  NOT NULL,
    sender_id         BIGINT  NOT NULL,

    content           TEXT    NOT NULL,
    attachment_url    VARCHAR(500) DEFAULT NULL,
    attachment_type   VARCHAR(20)  DEFAULT NULL,
    attachment_name   VARCHAR(255) DEFAULT NULL,
    attachment_size   VARCHAR(30)  DEFAULT NULL,

    created_at        DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_msg_conv
        FOREIGN KEY (conversation_id) REFERENCES conversations(id) ON DELETE CASCADE,

    CONSTRAINT fk_msg_sender
        FOREIGN KEY (sender_id) REFERENCES users(id) ON DELETE CASCADE,

    -- Composite index: cursor-based pagination trên conversation
    INDEX idx_msg_conv_time_id (conversation_id, created_at, id),

    INDEX idx_msg_sender (sender_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 5. HIDDEN_MESSAGES (Ẩn tin nhắn riêng ở phía người dùng)
-- =====================================================

CREATE TABLE IF NOT EXISTS hidden_messages (
    id          BIGINT      AUTO_INCREMENT PRIMARY KEY,
    user_id     BIGINT      NOT NULL,
    message_id  BIGINT      NOT NULL,
    created_at  DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_hm_user
        FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE,
    CONSTRAINT fk_hm_message
        FOREIGN KEY (message_id) REFERENCES messages(id) ON DELETE CASCADE,
    CONSTRAINT uq_hm_user_message
        UNIQUE (user_id, message_id),

    INDEX idx_hm_user    (user_id),
    INDEX idx_hm_message (message_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- SAMPLE DATA: 1 cuộc chat riêng giữa son_tv1 và duc_tv2
-- =====================================================

INSERT INTO users (username, password, full_name, is_online) VALUES
('son_tv1',   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Nguyễn Giang Sơn', TRUE),
('duc_tv2',   '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Đức',              TRUE),
('hieu_tv3',  '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Hiếu',             FALSE),
('luong_tv4', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Lương',            FALSE);

INSERT INTO conversations (name, type, created_by)
VALUES (NULL, 'PRIVATE', 1);

INSERT INTO conversation_members (conversation_id, user_id, role) VALUES
(1, 1, 'MEMBER'),
(1, 2, 'MEMBER');

INSERT INTO messages (conversation_id, sender_id, content) VALUES
(1, 1, 'Chào Đức, thống nhất cấu trúc DB nhé!'),
(1, 2, 'Ok Sơn, mình tạo xong bảng rồi.'),
(1, 1, 'Oke, giờ tiến hành viết API lịch sử tin nhắn.'),
(1, 2, 'Mình bắt đầu ngay!');

UPDATE conversation_members SET last_read_message_id = 4
WHERE conversation_id = 1;
