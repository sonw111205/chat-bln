package nhom3.chatbln.service;

import nhom3.chatbln.dto.MessageDto;
import nhom3.chatbln.dto.MessageHistoryResponse;
import nhom3.chatbln.dto.SendMessageRequest;
import nhom3.chatbln.dto.SenderDto;
import nhom3.chatbln.entity.Conversation;
import nhom3.chatbln.entity.Message;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.ConversationMemberRepository;
import nhom3.chatbln.repository.ConversationRepository;
import nhom3.chatbln.repository.MessageRepository;
import nhom3.chatbln.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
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
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public MessageService(MessageRepository messageRepository,
                          ConversationRepository conversationRepository,
                          ConversationMemberRepository memberRepository,
                          UserRepository userRepository,
                          SimpMessagingTemplate messagingTemplate) {
        this.messageRepository = messageRepository;
        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional(readOnly = true)
    public MessageHistoryResponse getMessageHistory(
            Long conversationId, String username,
            Long beforeId, Integer limit) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng: " + username));

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cuộc hội thoại: " + conversationId));

        boolean isMember = memberRepository.existsByConversation_IdAndUser_Id(conversationId, user.getId());
        if (!isMember) {
            throw new IllegalArgumentException("Bạn không phải thành viên của cuộc hội thoại này");
        }

        int pageSize = (limit != null && limit > 0 && limit <= 100) ? limit : DEFAULT_PAGE_SIZE;
        PageRequest pageable = PageRequest.of(0, pageSize + 1);

        List<Message> messages;
        if (beforeId == null) {
            messages = messageRepository.findLatestMessages(conversationId, pageable);
        } else {
            messages = messageRepository.findMessagesBefore(conversationId, beforeId, pageable);
        }

        boolean hasMore = messages.size() > pageSize;
        if (hasMore) {
            messages = messages.subList(0, pageSize);
        }

        Collections.reverse(messages);

        List<MessageDto> dtos = messages.stream()
                .map(this::toDto)
                .collect(Collectors.toList());

        MessageHistoryResponse response = new MessageHistoryResponse();
        response.setConversationId(conversationId);
        response.setConversationType(conversation.getType().name());
        response.setMessages(dtos);
        response.setSize(dtos.size());
        response.setHasMore(hasMore);
        response.setOldestMessageId(dtos.isEmpty() ? null : dtos.get(0).getId());

        return response;
    }

    @Transactional
    public MessageDto sendMessage(String username, Long conversationId, String content) {
        SendMessageRequest req = new SendMessageRequest(content);
        return sendMessage(username, conversationId, req);
    }

    @Transactional
    public MessageDto sendMessage(String username, Long conversationId, SendMessageRequest request) {
        User sender = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng: " + username));

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cuộc hội thoại: " + conversationId));

        boolean isMember = memberRepository.existsByConversation_IdAndUser_Id(conversationId, sender.getId());
        if (!isMember) {
            throw new IllegalArgumentException("Bạn không phải thành viên của cuộc hội thoại này");
        }

        Message message = new Message();
        message.setConversation(conversation);
        message.setSender(sender);
        message.setContent(request.getContent());
        message.setAttachmentUrl(request.getAttachmentUrl());
        message.setAttachmentType(request.getAttachmentType());
        message.setAttachmentName(request.getAttachmentName());
        message.setAttachmentSize(request.getAttachmentSize());

        message = messageRepository.save(message);

        MessageDto dto = toDto(message);

        // Phát realtime tin nhắn tới tất cả client đang subscribe cuộc hội thoại
        messagingTemplate.convertAndSend("/topic/conversations/" + conversationId, dto);

        // Phát realtime tới kênh riêng của từng thành viên để nhận được cả hội thoại mới tạo
        memberRepository.findByConversation_Id(conversationId).forEach(member -> {
            if (member.getUser() != null && member.getUser().getUsername() != null) {
                messagingTemplate.convertAndSend(
                        "/topic/users/" + member.getUser().getUsername(),
                        dto
                );
            }
        });

        return dto;
    }

    public MessageDto toDto(Message msg) {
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
                msg.getAttachmentUrl(),
                msg.getAttachmentType(),
                msg.getAttachmentName(),
                msg.getAttachmentSize(),
                msg.getCreatedAt()
        );
    }
}
