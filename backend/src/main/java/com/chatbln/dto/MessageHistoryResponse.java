package com.chatbln.dto;

import java.util.List;

/**
 * Response phân trang cho API lịch sử tin nhắn.
 * Dùng cursor-based pagination (lastMessageId) thay vì page number
 * → hiệu quả hơn khi dữ liệu realtime liên tục thêm mới.
 */
public class MessageHistoryResponse {

    private Long conversationId;
    private String conversationType;
    private List<MessageDto> messages;

    // Pagination metadata
    private int size;              // Số tin nhắn trả về lần này
    private boolean hasMore;       // Còn tin nhắn cũ hơn không?
    private Long oldestMessageId;  // ID tin nhắn cũ nhất trong trang → dùng làm cursor cho request tiếp

    public MessageHistoryResponse() {}

    public Long getConversationId() { return conversationId; }
    public void setConversationId(Long conversationId) { this.conversationId = conversationId; }

    public String getConversationType() { return conversationType; }
    public void setConversationType(String conversationType) { this.conversationType = conversationType; }

    public List<MessageDto> getMessages() { return messages; }
    public void setMessages(List<MessageDto> messages) { this.messages = messages; }

    public int getSize() { return size; }
    public void setSize(int size) { this.size = size; }

    public boolean isHasMore() { return hasMore; }
    public void setHasMore(boolean hasMore) { this.hasMore = hasMore; }

    public Long getOldestMessageId() { return oldestMessageId; }
    public void setOldestMessageId(Long oldestMessageId) { this.oldestMessageId = oldestMessageId; }
}
