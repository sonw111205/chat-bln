package nhom3.chatbln.dto;

import java.time.LocalDateTime;
import java.util.List;

public class DeleteMessagesResponse {
    private Long conversationId;
    private String mode;
    private List<Long> deletedIds;
    private String lastMessage;
    private String lastMessageSenderName;
    private String lastMessageSenderUsername;
    private LocalDateTime lastMessageTime;

    public DeleteMessagesResponse() {
    }

    public DeleteMessagesResponse(
            Long conversationId,
            String mode,
            List<Long> deletedIds,
            String lastMessage,
            String lastMessageSenderName,
            String lastMessageSenderUsername,
            LocalDateTime lastMessageTime
    ) {
        this.conversationId = conversationId;
        this.mode = mode;
        this.deletedIds = deletedIds;
        this.lastMessage = lastMessage;
        this.lastMessageSenderName = lastMessageSenderName;
        this.lastMessageSenderUsername = lastMessageSenderUsername;
        this.lastMessageTime = lastMessageTime;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long conversationId) {
        this.conversationId = conversationId;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }

    public List<Long> getDeletedIds() {
        return deletedIds;
    }

    public void setDeletedIds(List<Long> deletedIds) {
        this.deletedIds = deletedIds;
    }

    public String getLastMessage() {
        return lastMessage;
    }

    public void setLastMessage(String lastMessage) {
        this.lastMessage = lastMessage;
    }

    public String getLastMessageSenderName() {
        return lastMessageSenderName;
    }

    public void setLastMessageSenderName(String lastMessageSenderName) {
        this.lastMessageSenderName = lastMessageSenderName;
    }

    public String getLastMessageSenderUsername() {
        return lastMessageSenderUsername;
    }

    public void setLastMessageSenderUsername(String lastMessageSenderUsername) {
        this.lastMessageSenderUsername = lastMessageSenderUsername;
    }

    public LocalDateTime getLastMessageTime() {
        return lastMessageTime;
    }

    public void setLastMessageTime(LocalDateTime lastMessageTime) {
        this.lastMessageTime = lastMessageTime;
    }
}
