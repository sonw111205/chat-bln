package nhom3.chatbln.dto;

import java.time.LocalDateTime;

public class ConversationItemResponse {
    private Long id;
    private String name;
    private String type;
    private String avatarUrl;
    private Boolean isOnline;
    private Long targetUserId;
    private String lastMessage;
    private LocalDateTime lastMessageTime;

    public ConversationItemResponse() {
    }

    public ConversationItemResponse(Long id, String name, String type, String avatarUrl,
                                    Boolean isOnline, Long targetUserId,
                                    String lastMessage, LocalDateTime lastMessageTime) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.avatarUrl = avatarUrl;
        this.isOnline = isOnline;
        this.targetUserId = targetUserId;
        this.lastMessage = lastMessage;
        this.lastMessageTime = lastMessageTime;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getType() {
        return type;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public Boolean getIsOnline() {
        return isOnline;
    }

    public Long getTargetUserId() {
        return targetUserId;
    }

    public String getLastMessage() {
        return lastMessage;
    }

    public LocalDateTime getLastMessageTime() {
        return lastMessageTime;
    }
}
