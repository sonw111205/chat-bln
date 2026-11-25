package nhom3.chatbln.dto;

import java.time.LocalDateTime;

public class MessageDto {
    private Long id;
    private Long conversationId;
    private SenderDto sender;
    private String content;
    private String attachmentUrl;
    private String attachmentType;
    private String attachmentName;
    private String attachmentSize;
    private LocalDateTime createdAt;

    public MessageDto() {
    }

    public MessageDto(Long id, Long conversationId, SenderDto sender, String content, LocalDateTime createdAt) {
        this(id, conversationId, sender, content, null, null, null, null, createdAt);
    }

    public MessageDto(Long id, Long conversationId, SenderDto sender, String content,
                      String attachmentUrl, String attachmentType, String attachmentName, String attachmentSize,
                      LocalDateTime createdAt) {
        this.id = id;
        this.conversationId = conversationId;
        this.sender = sender;
        this.content = content;
        this.attachmentUrl = attachmentUrl;
        this.attachmentType = attachmentType;
        this.attachmentName = attachmentName;
        this.attachmentSize = attachmentSize;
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

    public String getAttachmentUrl() {
        return attachmentUrl;
    }

    public String getAttachmentType() {
        return attachmentType;
    }

    public String getAttachmentName() {
        return attachmentName;
    }

    public String getAttachmentSize() {
        return attachmentSize;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
