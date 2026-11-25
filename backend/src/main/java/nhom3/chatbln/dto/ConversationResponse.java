package nhom3.chatbln.dto;

import nhom3.chatbln.entity.ConversationType;
import java.time.LocalDateTime;

public class ConversationResponse {

    private Long id;
    private String name;
    private ConversationType type;
    private String groupVisibility;
    private String inviteCode;
    private Long createdById;
    private LocalDateTime createdAt;

    public ConversationResponse(Long id, String name,
                                ConversationType type,
                                Long createdById,
                                LocalDateTime createdAt) {
        this(id, name, type, null, null, createdById, createdAt);
    }

    public ConversationResponse(Long id, String name,
                                ConversationType type,
                                String groupVisibility,
                                String inviteCode,
                                Long createdById,
                                LocalDateTime createdAt) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.groupVisibility = groupVisibility;
        this.inviteCode = inviteCode;
        this.createdById = createdById;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public ConversationType getType() {
        return type;
    }

    public String getGroupVisibility() {
        return groupVisibility;
    }

    public String getInviteCode() {
        return inviteCode;
    }

    public Long getCreatedById() {
        return createdById;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
