package com.chatbln.dto;

import java.time.LocalDateTime;

/**
 * DTO đại diện 1 tin nhắn trong response lịch sử.
 */
public class MessageDto {
    private Long id;
    private Long conversationId;
    private SenderDto sender;
    private String content;
    private LocalDateTime createdAt;

    public MessageDto() {}

    public MessageDto(Long id, Long conversationId, SenderDto sender,
                      String content, LocalDateTime createdAt) {
        this.id = id;
        this.conversationId = conversationId;
        this.sender = sender;
        this.content = content;
        this.createdAt = createdAt;
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }

    public Long getConversationId() { return conversationId; }
    public void setConversationId(Long conversationId) { this.conversationId = conversationId; }

    public SenderDto getSender() { return sender; }
    public void setSender(SenderDto sender) { this.sender = sender; }

    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
