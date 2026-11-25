package nhom3.chatbln.service;

import nhom3.chatbln.dto.DeleteMessagesResponse;
import nhom3.chatbln.dto.MessageDto;
import nhom3.chatbln.dto.MessageHistoryResponse;
import nhom3.chatbln.dto.SendMessageRequest;
import nhom3.chatbln.dto.SenderDto;
import nhom3.chatbln.entity.Conversation;
import nhom3.chatbln.entity.ConversationMember;
import nhom3.chatbln.entity.ConversationMemberRole;
import nhom3.chatbln.entity.ConversationType;
import nhom3.chatbln.entity.HiddenMessage;
import nhom3.chatbln.entity.Message;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.ConversationMemberRepository;
import nhom3.chatbln.repository.ConversationRepository;
import nhom3.chatbln.repository.FriendshipRepository;
import nhom3.chatbln.repository.HiddenMessageRepository;
import nhom3.chatbln.repository.MessageRepository;
import nhom3.chatbln.repository.UserRepository;
import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
public class MessageService {

    private static final int DEFAULT_PAGE_SIZE = 30;

    private final MessageRepository messageRepository;
    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final FriendshipRepository friendshipRepository;
    private final HiddenMessageRepository hiddenMessageRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public MessageService(MessageRepository messageRepository,
                          ConversationRepository conversationRepository,
                          ConversationMemberRepository memberRepository,
                          FriendshipRepository friendshipRepository,
                          HiddenMessageRepository hiddenMessageRepository,
                          UserRepository userRepository,
                          SimpMessagingTemplate messagingTemplate) {
        this.messageRepository = messageRepository;
        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
        this.friendshipRepository = friendshipRepository;
        this.hiddenMessageRepository = hiddenMessageRepository;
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
            messages = messageRepository.findLatestMessagesVisibleToUser(conversationId, user.getId(), pageable);
        } else {
            messages = messageRepository.findMessagesBeforeVisibleToUser(conversationId, user.getId(), beforeId, pageable);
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

        List<ConversationMember> convMembers = memberRepository.findByConversation_Id(conversationId);
        if (conversation.getType() == ConversationType.PRIVATE) {
            for (ConversationMember cm : convMembers) {
                if (cm.getUser() != null && !cm.getUser().getId().equals(sender.getId())) {
                    if (!friendshipRepository.areFriends(sender.getId(), cm.getUser().getId())) {
                        throw new IllegalArgumentException(
                                "Hai bạn hiện không còn là bạn bè. Vui lòng kết bạn lại để tiếp tục nhắn tin."
                        );
                    }
                    break;
                }
            }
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

        messagingTemplate.convertAndSend("/topic/conversations/" + conversationId, dto);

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

    @Transactional
    public DeleteMessagesResponse deleteMessages(
            String username,
            Long conversationId,
            List<Long> rawMessageIds,
            String rawMode
    ) {
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng: " + username));

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cuộc hội thoại: " + conversationId));

        ConversationMember membership = memberRepository
                .findByConversation_IdAndUser_Id(conversationId, currentUser.getId())
                .orElseThrow(() -> new IllegalArgumentException("Bạn không phải thành viên của cuộc hội thoại này"));

        List<Long> distinctIds = rawMessageIds == null ? List.of() : rawMessageIds.stream()
                .filter(Objects::nonNull)
                .distinct()
                .toList();

        if (distinctIds.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng chọn ít nhất một dòng tin nhắn để xóa");
        }

        Long convId = conversation.getId();
        LocalDateTime convCreatedAt = conversation.getCreatedAt();
        Long currentUserId = currentUser.getId();
        String currentUsername = currentUser.getUsername();

        List<Message> targetMessages = messageRepository.findByIdInAndConversation_Id(distinctIds, convId);
        if (targetMessages.isEmpty()) {
            return buildDeleteResponseForUser(convId, convCreatedAt, currentUserId, normalizeMode(rawMode), List.of());
        }

        String mode = normalizeMode(rawMode);
        List<Long> targetIds = targetMessages.stream().map(Message::getId).toList();

        if ("FOR_EVERYONE".equals(mode)) {
            List<ConversationMember> groupMembersSnapshot = conversation.getType() == ConversationType.GROUP
                    ? memberRepository.findByConversation_Id(convId)
                    : List.of();
            boolean hasExplicitAdmin = groupMembersSnapshot.stream()
                    .anyMatch(x -> x.getRole() == ConversationMemberRole.ADMIN);
            boolean isGroupAdminOrCreator = conversation.getType() == ConversationType.GROUP && (
                    membership.getRole() == ConversationMemberRole.ADMIN ||
                    (!hasExplicitAdmin && conversation.getCreatedBy() != null && conversation.getCreatedBy().getId().equals(currentUserId))
            );

            // Trong nhóm: thành viên thường chỉ được xóa với mọi người đối với tin nhắn do chính mình gửi;
            // Admin/chủ nhóm xóa được mọi tin nhắn trong nhóm; chat 1-1 xóa được các dòng đã chọn.
            if (conversation.getType() == ConversationType.GROUP && !isGroupAdminOrCreator) {
                boolean hasOthersMessage = targetMessages.stream()
                        .anyMatch(m -> m.getSender() == null || !m.getSender().getId().equals(currentUserId));
                if (hasOthersMessage) {
                    throw new IllegalArgumentException(
                            "Trong nhóm, thành viên chỉ được thu hồi tin nhắn do chính mình gửi (hoặc chọn 'Xóa ở phía tôi')."
                    );
                }
            }

            record MemberTarget(Long userId, String username) {}
            List<MemberTarget> memberTargets = new ArrayList<>();
            for (ConversationMember cm : memberRepository.findByConversation_Id(convId)) {
                if (cm.getUser() != null && cm.getUser().getUsername() != null) {
                    memberTargets.add(new MemberTarget(cm.getUser().getId(), cm.getUser().getUsername()));
                }
            }

            memberRepository.clearLastReadForMessages(targetIds);
            hiddenMessageRepository.deleteAllByMessageIds(targetIds);
            messageRepository.deleteByIdsAndConversationId(targetIds, convId);

            DeleteMessagesResponse callerResponse = buildDeleteResponseForUser(
                    convId, convCreatedAt, currentUserId, "FOR_EVERYONE", targetIds);

            for (MemberTarget target : memberTargets) {
                DeleteMessagesResponse memberPayload = buildDeleteResponseForUser(
                        convId, convCreatedAt, target.userId(), "FOR_EVERYONE", targetIds);
                messagingTemplate.convertAndSend(
                        "/topic/users/" + target.username() + "/deletions",
                        memberPayload
                );
            }

            return callerResponse;
        }

        // Mode mặc định: FOR_ME (chỉ ẩn riêng ở phía tài khoản của người bấm xóa)
        for (Message msg : targetMessages) {
            if (!hiddenMessageRepository.existsByUser_IdAndMessage_Id(currentUserId, msg.getId())) {
                hiddenMessageRepository.save(new HiddenMessage(currentUser, msg));
            }
        }

        DeleteMessagesResponse selfResponse = buildDeleteResponseForUser(
                convId, convCreatedAt, currentUserId, "FOR_ME", targetIds);

        messagingTemplate.convertAndSend(
                "/topic/users/" + currentUsername + "/deletions",
                selfResponse
        );

        return selfResponse;
    }

    private String normalizeMode(String rawMode) {
        if (rawMode != null && "FOR_EVERYONE".equalsIgnoreCase(rawMode.trim())) {
            return "FOR_EVERYONE";
        }
        return "FOR_ME";
    }

    private DeleteMessagesResponse buildDeleteResponseForUser(
            Long conversationId,
            LocalDateTime conversationCreatedAt,
            Long userId,
            String mode,
            List<Long> deletedIds
    ) {
        List<Message> latestList = messageRepository.findLatestMessagesVisibleToUser(
                conversationId, userId, PageRequest.of(0, 1));
        String lastMsg = null;
        String lastSenderName = null;
        String lastSenderUsername = null;
        LocalDateTime lastTime = conversationCreatedAt;
        if (!latestList.isEmpty()) {
            Message latest = latestList.get(0);
            lastMsg = latest.getContent();
            if (latest.getSender() != null) {
                lastSenderName = latest.getSender().getFullName();
                lastSenderUsername = latest.getSender().getUsername();
            }
            lastTime = latest.getCreatedAt();
        }
        return new DeleteMessagesResponse(
                conversationId,
                mode,
                deletedIds,
                lastMsg,
                lastSenderName,
                lastSenderUsername,
                lastTime
        );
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
