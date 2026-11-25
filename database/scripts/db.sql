-- =====================================================
-- PROJECT: CHAT BLN
-- DATABASE: chat_bln (8 BẢNG CHUẨN HÓA)
-- COMPATIBLE: MySQL 8.0/8.4+ & MariaDB 10.6/11.4+
-- =====================================================

CREATE DATABASE IF NOT EXISTS chat_bln
CHARACTER SET utf8mb4
COLLATE utf8mb4_unicode_ci;

USE chat_bln;

-- Xóa bảng theo thứ tự ngược lại của khóa ngoại nếu chạy lại script
SET FOREIGN_KEY_CHECKS = 0;
DROP TABLE IF EXISTS group_join_requests;
DROP TABLE IF EXISTS friend_request_logs;
DROP TABLE IF EXISTS hidden_messages;
DROP TABLE IF EXISTS conversation_members;
DROP TABLE IF EXISTS messages;
DROP TABLE IF EXISTS conversations;
DROP TABLE IF EXISTS friendships;
DROP TABLE IF EXISTS users;
SET FOREIGN_KEY_CHECKS = 1;

-- =====================================================
-- 1. USERS
-- =====================================================

CREATE TABLE users (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    username VARCHAR(50) NOT NULL,
    password VARCHAR(255) NOT NULL,
    full_name VARCHAR(100) NOT NULL,
    email VARCHAR(120) DEFAULT NULL,
    phone VARCHAR(20) DEFAULT NULL,
    gender VARCHAR(20) DEFAULT 'Khác',
    dob DATE DEFAULT NULL,
    bio VARCHAR(300) DEFAULT NULL,
    avatar_url MEDIUMTEXT DEFAULT NULL,

    is_online BOOLEAN NOT NULL DEFAULT FALSE,
    presence_status VARCHAR(20) NOT NULL DEFAULT 'ONLINE',
    last_seen DATETIME(3) DEFAULT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT uq_users_username UNIQUE (username),

    INDEX idx_users_email (email),
    INDEX idx_users_full_name (full_name),
    INDEX idx_users_online (is_online)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 2. FRIENDSHIPS
-- =====================================================

CREATE TABLE friendships (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    requester_id BIGINT NOT NULL,
    addressee_id BIGINT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_friend_requester
        FOREIGN KEY (requester_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_friend_addressee
        FOREIGN KEY (addressee_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT uq_friendship
        UNIQUE (requester_id, addressee_id),

    CONSTRAINT chk_friend_not_self
        CHECK (requester_id <> addressee_id),

    CONSTRAINT chk_friend_status
        CHECK (status IN ('PENDING', 'ACCEPTED', 'REJECTED')),

    INDEX idx_friend_addressee_status (addressee_id, status),
    INDEX idx_friend_requester_status (requester_id, status)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 3. FRIEND REQUEST LOGS (Giới hạn tối đa 5 lần/ngày/cặp chống spam)
-- =====================================================

CREATE TABLE friend_request_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    requester_id BIGINT NOT NULL,
    addressee_id BIGINT NOT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_frl_requester
        FOREIGN KEY (requester_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_frl_addressee
        FOREIGN KEY (addressee_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    INDEX idx_frl_pair_time (requester_id, addressee_id, created_at)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 4. CONVERSATIONS
-- =====================================================

CREATE TABLE conversations (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    name VARCHAR(100) DEFAULT NULL,
    type VARCHAR(20) NOT NULL,
    group_visibility VARCHAR(20) DEFAULT NULL,
    invite_code VARCHAR(32) DEFAULT NULL,

    created_by BIGINT DEFAULT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_conv_creator
        FOREIGN KEY (created_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT uq_conv_invite_code
        UNIQUE (invite_code),

    CONSTRAINT chk_conv_type
        CHECK (type IN ('PRIVATE', 'GROUP')),

    CONSTRAINT chk_conv_name
        CHECK (
            (type = 'PRIVATE' AND name IS NULL)
            OR
            (type = 'GROUP' AND name IS NOT NULL)
        ),

    CONSTRAINT chk_conv_group_visibility
        CHECK (
            (type = 'PRIVATE' AND group_visibility IS NULL)
            OR
            (type = 'GROUP' AND group_visibility IN ('PUBLIC', 'PRIVATE'))
        ),

    INDEX idx_conv_created_by (created_by),
    INDEX idx_conv_type (type)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 5. MESSAGES (Đặt trước conversation_members vì có FK trỏ tới)
-- =====================================================

CREATE TABLE messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    conversation_id BIGINT NOT NULL,
    sender_id BIGINT NOT NULL,

    content TEXT NOT NULL,
    attachment_url VARCHAR(500) DEFAULT NULL,
    attachment_type VARCHAR(20) DEFAULT NULL,
    attachment_name VARCHAR(255) DEFAULT NULL,
    attachment_size VARCHAR(30) DEFAULT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_msg_conv
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_msg_sender
        FOREIGN KEY (sender_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    INDEX idx_msg_conv_time_id
        (conversation_id, created_at, id),

    INDEX idx_msg_sender (sender_id)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 6. CONVERSATION MEMBERS (ADMIN = Trưởng nhóm, DEPUTY = Phó nhóm, MEMBER = Thành viên)
-- =====================================================

CREATE TABLE conversation_members (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    conversation_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,

    role VARCHAR(20) NOT NULL DEFAULT 'MEMBER',

    last_read_message_id BIGINT DEFAULT NULL,

    joined_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_cm_conv
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_cm_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_cm_last_read
        FOREIGN KEY (last_read_message_id)
        REFERENCES messages(id)
        ON DELETE SET NULL,

    CONSTRAINT uq_conv_member
        UNIQUE (conversation_id, user_id),

    CONSTRAINT chk_cm_role
        CHECK (role IN ('ADMIN', 'DEPUTY', 'MEMBER')),

    INDEX idx_cm_user (user_id),
    INDEX idx_cm_last_read (last_read_message_id)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 7. HIDDEN MESSAGES (Xóa tin nhắn ở phía tôi - FOR_ME)
-- =====================================================

CREATE TABLE hidden_messages (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    user_id BIGINT NOT NULL,
    message_id BIGINT NOT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_hm_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_hm_message
        FOREIGN KEY (message_id)
        REFERENCES messages(id)
        ON DELETE CASCADE,

    CONSTRAINT uq_hm_user_message
        UNIQUE (user_id, message_id),

    INDEX idx_hm_user (user_id),
    INDEX idx_hm_message (message_id)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- 8. GROUP JOIN REQUESTS (Phê duyệt tham gia nhóm riêng tư bởi ADMIN / DEPUTY)
-- =====================================================

CREATE TABLE group_join_requests (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,

    conversation_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,

    status VARCHAR(20) NOT NULL DEFAULT 'PENDING',
    reviewed_by BIGINT DEFAULT NULL,

    created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
    updated_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3)
        ON UPDATE CURRENT_TIMESTAMP(3),

    CONSTRAINT fk_gjr_conv
        FOREIGN KEY (conversation_id)
        REFERENCES conversations(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_gjr_user
        FOREIGN KEY (user_id)
        REFERENCES users(id)
        ON DELETE CASCADE,

    CONSTRAINT fk_gjr_reviewer
        FOREIGN KEY (reviewed_by)
        REFERENCES users(id)
        ON DELETE SET NULL,

    CONSTRAINT uq_gjr_conv_user
        UNIQUE (conversation_id, user_id),

    CONSTRAINT chk_gjr_status
        CHECK (status IN ('PENDING', 'APPROVED', 'REJECTED')),

    INDEX idx_gjr_conv_status (conversation_id, status),
    INDEX idx_gjr_user_status (user_id, status)
) ENGINE=InnoDB
DEFAULT CHARSET=utf8mb4
COLLATE=utf8mb4_unicode_ci;


-- =====================================================
-- SAMPLE DATA
-- =====================================================

-- Mật khẩu mặc định cho cả 4 tài khoản mẫu bên dưới là: 123456
-- (Đã được mã hóa bằng chuẩn BCrypt $2a$10$ để đăng nhập test ngay)

INSERT INTO users
(username, password, full_name, email, phone, gender, dob, bio, is_online)
VALUES
('son_tv1', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Nguyễn Giang Sơn', 'son.nguyen@chatbln.vn', '0912 345 678', 'Nam', '2003-08-15', 'Nhóm trưởng • Backend Java Spring Boot & WebSocket.', FALSE),
('duc_tv2', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Đức', 'duc.tv2@chatbln.vn', '0987 654 321', 'Nam', '2003-05-20', 'Database & REST API Developer • Chat BLN.', FALSE),
('hieu_tv3', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Hiếu', 'hieu.tv3@chatbln.vn', '0968 888 999', 'Nam', '2003-06-18', 'Frontend Angular Developer • Chat BLN.', FALSE),
('luong_tv4', '$2a$10$N9qo8uLOickgx2ZMRZoMyeIjZAgcfl7p92ldGxad68LJZdL17lhWy', 'Lương', 'luong.tv4@chatbln.vn', '0934 567 890', 'Nam', '2003-11-10', 'QA & Integration • Chat BLN.', FALSE);


-- Friendships
INSERT INTO friendships
(requester_id, addressee_id, status)
VALUES
(1, 2, 'ACCEPTED'),
(2, 3, 'PENDING');


-- Conversations
INSERT INTO conversations
(name, type, group_visibility, invite_code, created_by)
VALUES
(NULL, 'PRIVATE', NULL, NULL, 1),
('Nhóm 3 Đồ Án Chat BLN', 'GROUP', 'PUBLIC', 'grp_nhom3doan01', 1);


-- Messages
INSERT INTO messages
(conversation_id, sender_id, content)
VALUES
(1, 1, 'Chào Đức, thống nhất cấu trúc DB nhé!'),
(1, 2, 'Ok Sơn, mình tạo xong bảng rồi.'),
(2, 1, 'Anh em cập nhật tiến độ đồ án tại đây nhé.');


-- Conversation members
INSERT INTO conversation_members
(conversation_id, user_id, role, last_read_message_id)
VALUES
(1, 1, 'MEMBER', 2),
(1, 2, 'MEMBER', 2),
(2, 1, 'ADMIN', 3),
(2, 2, 'DEPUTY', 3),
(2, 3, 'MEMBER', 3),
(2, 4, 'MEMBER', 3);
