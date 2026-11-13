package nhom3.chatbln.dto;

import java.time.LocalDateTime;

public class MessageDto {
    private Long id;
    private Long conversationId;
    private SenderDto sender;
    private String content;
    private LocalDateTime createdAt;

    public MessageDto() {
    }

    public MessageDto(Long id, Long conversationId, SenderDto sender, String content, LocalDateTime createdAt) {
        this.id = id;
        this.conversationId = conversationId;
        this.sender = sender;
        this.content = content;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public SenderDto getSender() {
        return sender;
    }

    public String getContent() {
        return content;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
