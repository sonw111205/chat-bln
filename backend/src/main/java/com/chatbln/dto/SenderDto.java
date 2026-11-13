package com.chatbln.dto;

import java.time.LocalDateTime;

/**
 * DTO trả về thông tin sender gọn nhẹ (không leak password).
 */
public class SenderDto {
    private Long id;
    private String username;
    private String fullName;
    private String avatarUrl;

    public SenderDto() {}

    public SenderDto(Long id, String username, String fullName, String avatarUrl) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public String getUsername() { return username; }
    public void setUsername(String username) { this.username = username; }

    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }

    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
}
