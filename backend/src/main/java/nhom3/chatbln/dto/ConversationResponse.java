package nhom3.chatbln.dto;

import nhom3.chatbln.entity.ConversationType;
import java.time.LocalDateTime;

public class ConversationResponse {

    private Long id;
    private String name;
    private ConversationType type;
    private Long createdById;
    private LocalDateTime createdAt;

    public ConversationResponse(Long id, String name,
                                ConversationType type,
                                Long createdById,
                                LocalDateTime createdAt) {
        this.id = id;
        this.name = name;
        this.type = type;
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

    public Long getCreatedById() {
        return createdById;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}