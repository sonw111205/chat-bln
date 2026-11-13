package nhom3.chatbln.dto;

import java.util.List;

public class MessageHistoryResponse {
    private Long conversationId;
    private String conversationType;
    private List<MessageDto> messages;
    private int size;
    private boolean hasMore;
    private Long oldestMessageId;

    public MessageHistoryResponse() {
    }

    public MessageHistoryResponse(Long conversationId, String conversationType, List<MessageDto> messages,
                                  int size, boolean hasMore, Long oldestMessageId) {
        this.conversationId = conversationId;
        this.conversationType = conversationType;
        this.messages = messages;
        this.size = size;
        this.hasMore = hasMore;
        this.oldestMessageId = oldestMessageId;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public void setConversationId(Long conversationId) {
        this.conversationId = conversationId;
    }

    public String getConversationType() {
        return conversationType;
    }

    public void setConversationType(String conversationType) {
        this.conversationType = conversationType;
    }

    public List<MessageDto> getMessages() {
        return messages;
    }

    public void setMessages(List<MessageDto> messages) {
        this.messages = messages;
    }

    public int getSize() {
        return size;
    }

    public void setSize(int size) {
        this.size = size;
    }

    public boolean isHasMore() {
        return hasMore;
    }

    public void setHasMore(boolean hasMore) {
        this.hasMore = hasMore;
    }

    public Long getOldestMessageId() {
        return oldestMessageId;
    }

    public void setOldestMessageId(Long oldestMessageId) {
        this.oldestMessageId = oldestMessageId;
    }
}
