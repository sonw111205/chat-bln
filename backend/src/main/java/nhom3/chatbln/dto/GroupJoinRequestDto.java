package nhom3.chatbln.dto;

import java.time.LocalDateTime;

public class GroupJoinRequestDto {
    private Long id;
    private Long conversationId;
    private Long userId;
    private String username;
    private String fullName;
    private String avatarUrl;
    private String status;
    private LocalDateTime createdAt;

    public GroupJoinRequestDto() {
    }

    public GroupJoinRequestDto(Long id, Long conversationId, Long userId,
                               String username, String fullName, String avatarUrl,
                               String status, LocalDateTime createdAt) {
        this.id = id;
        this.conversationId = conversationId;
        this.userId = userId;
        this.username = username;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public String getFullName() {
        return fullName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public String getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
