package com.chatbln.service;

import com.chatbln.dto.MessageDto;
import com.chatbln.dto.MessageHistoryResponse;
import com.chatbln.dto.SenderDto;
import com.chatbln.entity.Conversation;
import com.chatbln.entity.Message;
import com.chatbln.repository.ConversationMemberRepository;
import com.chatbln.repository.ConversationRepository;
import com.chatbln.repository.MessageRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Collections;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class MessageService {

    private static final int DEFAULT_PAGE_SIZE = 30;

    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;

    public MessageService(MessageRepository messageRepository,
                          ConversationRepository conversationRepository,
                          ConversationMemberRepository memberRepository) {
        this.messageRepository = messageRepository;
        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
    }

    /**
     * Lấy lịch sử tin nhắn theo conversationId.
     *
     * @param conversationId  ID cuộc hội thoại
     * @param requesterId     ID user đang request (để kiểm tra quyền)
     * @param beforeId        Cursor: lấy tin cũ hơn ID này (null = lấy mới nhất)
     * @param limit           Số lượng tin nhắn mỗi trang (default 30)
     */
    @Transactional(readOnly = true)
    public MessageHistoryResponse getMessageHistory(
            Long conversationId, Long requesterId,
            Long beforeId, Integer limit) {

        // 1. Kiểm tra conversation tồn tại
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new RuntimeException("Conversation not found: " + conversationId));

        // 2. Kiểm tra requester có phải member không
        boolean isMember = memberRepository.existsByConversationIdAndUserId(conversationId, requesterId);
        if (!isMember) {
            throw new RuntimeException("Access denied: user " + requesterId
                    + " is not a member of conversation " + conversationId);
        }

        // 3. Xác định page size
        int pageSize = (limit != null && limit > 0 && limit <= 100) ? limit : DEFAULT_PAGE_SIZE;
        PageRequest pageable = PageRequest.of(0, pageSize + 1); // +1 để check hasMore

        // 4. Query tin nhắn
        List<Message> messages;
        if (beforeId == null) {
            messages = messageRepository.findLatestMessages(conversationId, pageable);
        } else {
            messages = messageRepository.findMessagesBefore(conversationId, beforeId, pageable);
        }

        // 5. Xác định hasMore
        boolean hasMore = messages.size() > pageSize;
        if (hasMore) {
            messages = messages.subList(0, pageSize);
        }

        // 6. Đảo lại thứ tự: cũ → mới (ASC) để frontend render từ trên xuống
        Collections.reverse(messages);

        // 7. Map Entity → DTO
        List<MessageDto> dtos = messages.stream()
                .map(this::toDto)
                .collect(Collectors.toList());

        // 8. Build response
        MessageHistoryResponse response = new MessageHistoryResponse();
        response.setConversationId(conversationId);
        response.setConversationType(conversation.getType());
        response.setMessages(dtos);
        response.setSize(dtos.size());
        response.setHasMore(hasMore);
        response.setOldestMessageId(dtos.isEmpty() ? null : dtos.get(0).getId());

        return response;
    }

    private MessageDto toDto(Message msg) {
        SenderDto sender = new SenderDto(
                msg.getSender().getId(),
                msg.getSender().getUsername(),
                msg.getSender().getFullName(),
                msg.getSender().getAvatarUrl()
        );
        return new MessageDto(
                msg.getId(),
                msg.getConversation().getId(),
                sender,
                msg.getContent(),
                msg.getCreatedAt()
        );
    }
}
