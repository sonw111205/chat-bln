package nhom3.chatbln.service;

import nhom3.chatbln.dto.ConversationItemResponse;
import nhom3.chatbln.dto.ConversationResponse;
import nhom3.chatbln.dto.FriendshipEventDto;
import nhom3.chatbln.dto.GroupMemberDto;
import nhom3.chatbln.entity.*;
import nhom3.chatbln.repository.*;

import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;

@Service
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final FriendshipRepository friendshipRepository;
    private final MessageRepository messageRepository;
    private final HiddenMessageRepository hiddenMessageRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public ConversationService(
            ConversationRepository conversationRepository,
            ConversationMemberRepository memberRepository,
            UserRepository userRepository,
            FriendshipRepository friendshipRepository,
            MessageRepository messageRepository,
            HiddenMessageRepository hiddenMessageRepository,
            SimpMessagingTemplate messagingTemplate) {

        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.friendshipRepository = friendshipRepository;
        this.messageRepository = messageRepository;
        this.hiddenMessageRepository = hiddenMessageRepository;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional(readOnly = true)
    public List<ConversationItemResponse> getUserConversations(String username) {
        User currentUser = userRepository.findByUsername(username)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản: " + username));

        List<ConversationMember> userMemberships = memberRepository.findByUser_Id(currentUser.getId());
        List<ConversationItemResponse> result = new ArrayList<>();

        for (ConversationMember cm : userMemberships) {
            Conversation conv = cm.getConversation();
            String name = conv.getName();
            String avatarUrl = null;
            Boolean isOnline = false;
            String presenceStatus = null;
            Long targetUserId = null;
            String targetUsername = null;
            String email = null;
            String phone = null;
            String gender = null;
            java.time.LocalDate dob = null;
            String bio = null;
            LocalDateTime lastSeen = null;
            Boolean isFriend = null;
            String friendshipStatus = null;
            List<GroupMemberDto> groupMembers = null;
            Integer memberCount = null;

            List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conv.getId());
            memberCount = allMembers.size();

            if (conv.getType() == ConversationType.PRIVATE) {
                for (ConversationMember other : allMembers) {
                    if (!other.getUser().getId().equals(currentUser.getId())) {
                        User friend = other.getUser();
                        name = friend.getFullName();
                        avatarUrl = friend.getAvatarUrl();
                        isOnline = friend.getEffectiveIsOnline();
                        presenceStatus = friend.getEffectivePresenceStatus();
                        targetUserId = friend.getId();
                        targetUsername = friend.getUsername();
                        email = friend.getEmail();
                        phone = friend.getPhone();
                        gender = friend.getGender();
                        dob = friend.getDob();
                        bio = friend.getBio();
                        lastSeen = friend.getLastSeen();

                        List<Friendship> relations = friendshipRepository
                                .findByRequester_IdAndAddressee_IdOrRequester_IdAndAddressee_Id(
                                        currentUser.getId(), friend.getId(),
                                        friend.getId(), currentUser.getId()
                                );
                        boolean accepted = relations.stream()
                                .anyMatch(f -> f.getStatus() == FriendshipStatus.ACCEPTED);
                        boolean pending = !accepted && relations.stream()
                                .anyMatch(f -> f.getStatus() == FriendshipStatus.PENDING);
                        isFriend = accepted;
                        friendshipStatus = accepted ? "ACCEPTED" : (pending ? "PENDING" : null);
                        break;
                    }
                }
            } else {
                groupMembers = mapSortedGroupMembers(conv, allMembers);
            }

            List<Message> latestList = messageRepository.findLatestMessagesVisibleToUser(
                    conv.getId(), currentUser.getId(), PageRequest.of(0, 1));
            String lastMessage = null;
            String lastMessageSenderName = null;
            String lastMessageSenderUsername = null;
            LocalDateTime lastMessageTime = conv.getCreatedAt();
            if (!latestList.isEmpty()) {
                Message latest = latestList.get(0);
                lastMessage = latest.getContent();
                if (latest.getSender() != null) {
                    lastMessageSenderName = latest.getSender().getFullName();
                    lastMessageSenderUsername = latest.getSender().getUsername();
                }
                lastMessageTime = latest.getCreatedAt();
            }

            ConversationItemResponse itemResp = new ConversationItemResponse(
                    conv.getId(),
                    name,
                    conv.getType().name(),
                    avatarUrl,
                    isOnline,
                    targetUserId,
                    targetUsername,
                    email,
                    phone,
                    gender,
                    dob,
                    bio,
                    lastSeen,
                    lastMessage,
                    lastMessageSenderName,
                    lastMessageSenderUsername,
                    lastMessageTime
            );
            boolean isCreatorAdmin = conv.getType() == ConversationType.GROUP && (
                    cm.getRole() == ConversationMemberRole.ADMIN ||
                    (conv.getCreatedBy() != null && conv.getCreatedBy().getId().equals(currentUser.getId()))
            );
            itemResp.setCurrentUserRole(isCreatorAdmin ? "ADMIN" : cm.getRole().name());
            itemResp.setMemberCount(memberCount);
            itemResp.setMembers(groupMembers);
            itemResp.setIsFriend(isFriend);
            itemResp.setFriendshipStatus(friendshipStatus);
            itemResp.setPresenceStatus(presenceStatus);
            result.add(itemResp);
        }

        result.sort(Comparator.comparing(
                ConversationItemResponse::getLastMessageTime,
                Comparator.nullsLast(Comparator.reverseOrder())
        ));

        return result;
    }

    @Transactional(readOnly = true)
    public List<GroupMemberDto> getConversationMembers(String currentUsername, Long conversationId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Conversation conv = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cuộc hội thoại"));

        boolean isMember = memberRepository.existsByConversation_IdAndUser_Id(conversationId, currentUser.getId());
        if (!isMember) {
            throw new IllegalArgumentException("Bạn không phải thành viên của cuộc hội thoại này");
        }

        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        return mapSortedGroupMembers(conv, allMembers);
    }

    private List<GroupMemberDto> mapSortedGroupMembers(Conversation conv, List<ConversationMember> allMembers) {
        Long creatorId = conv.getCreatedBy() != null ? conv.getCreatedBy().getId() : null;
        List<GroupMemberDto> dtos = new ArrayList<>();
        for (ConversationMember m : allMembers) {
            User u = m.getUser();
            if (u == null) continue;
            boolean isAdmin = m.getRole() == ConversationMemberRole.ADMIN ||
                    (creatorId != null && creatorId.equals(u.getId()));
            dtos.add(new GroupMemberDto(
                    u.getId(),
                    u.getUsername(),
                    u.getFullName(),
                    u.getAvatarUrl(),
                    isAdmin ? "ADMIN" : "MEMBER",
                    u.getEffectiveIsOnline(),
                    u.getEffectivePresenceStatus(),
                    u.getLastSeen(),
                    m.getJoinedAt()
            ));
        }
        dtos.sort(Comparator
                .comparing((GroupMemberDto d) -> !"ADMIN".equalsIgnoreCase(d.getRole()))
                .thenComparing(d -> !Boolean.TRUE.equals(d.getIsOnline()))
                .thenComparing(d -> (d.getFullName() != null ? d.getFullName() : d.getUsername()).toLowerCase())
        );
        return dtos;
    }

    @Transactional
    public ConversationResponse createPrivateConversation(
            String currentUsername, Long targetUserId) {

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản hiện tại"));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy người dùng cần trò chuyện"));

        if (currentUser.getId().equals(targetUser.getId())) {
            throw new IllegalArgumentException(
                    "Bạn không thể tạo cuộc trò chuyện với chính mình");
        }

        boolean isFriend =
                friendshipRepository
                        .existsByRequester_IdAndAddressee_IdAndStatus(
                                currentUser.getId(),
                                targetUser.getId(),
                                FriendshipStatus.ACCEPTED
                        )
                        ||
                        friendshipRepository
                                .existsByRequester_IdAndAddressee_IdAndStatus(
                                        targetUser.getId(),
                                        currentUser.getId(),
                                        FriendshipStatus.ACCEPTED
                                );

        if (!isFriend) {
            throw new IllegalArgumentException(
                    "Bạn cần kết bạn trước khi bắt đầu trò chuyện");
        }

        var existingConversation =
                conversationRepository.findPrivateConversationBetweenUsers(
                        ConversationType.PRIVATE,
                        currentUser.getId(),
                        targetUser.getId()
                );

        if (existingConversation.isPresent()) {
            Conversation existing = existingConversation.get();
            return toResponse(existing);
        }

        Conversation conversation = new Conversation();
        conversation.setType(ConversationType.PRIVATE);
        conversation.setName(null);
        conversation.setCreatedBy(currentUser);

        conversation = conversationRepository.save(conversation);

        ConversationMember member1 = new ConversationMember();
        member1.setConversation(conversation);
        member1.setUser(currentUser);
        member1.setRole(ConversationMemberRole.MEMBER);

        ConversationMember member2 = new ConversationMember();
        member2.setConversation(conversation);
        member2.setUser(targetUser);
        member2.setRole(ConversationMemberRole.MEMBER);

        memberRepository.save(member1);
        memberRepository.save(member2);

        return toResponse(conversation);
    }

    @Transactional
    public ConversationResponse createGroupConversation(
            String currentUsername, String groupName, List<Long> memberIds) {

        User creator = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        if (groupName == null || groupName.isBlank()) {
            throw new IllegalArgumentException("Tên nhóm không được để trống");
        }

        Conversation newConv = new Conversation();
        newConv.setType(ConversationType.GROUP);
        newConv.setName(groupName.trim());
        newConv.setCreatedBy(creator);
        final Conversation conversation = conversationRepository.save(newConv);

        ConversationMember adminMember = new ConversationMember();
        adminMember.setConversation(conversation);
        adminMember.setUser(creator);
        adminMember.setRole(ConversationMemberRole.ADMIN);
        memberRepository.save(adminMember);

        List<String> notifyUsernames = new ArrayList<>();
        if (memberIds != null) {
            java.util.Set<Long> addedUserIds = new java.util.HashSet<>();
            addedUserIds.add(creator.getId());
            for (Long memberId : memberIds) {
                if (memberId == null || !addedUserIds.add(memberId)) continue;
                userRepository.findById(memberId).ifPresent(target -> {
                    ConversationMember cm = new ConversationMember();
                    cm.setConversation(conversation);
                    cm.setUser(target);
                    cm.setRole(ConversationMemberRole.MEMBER);
                    memberRepository.save(cm);
                    if (target.getUsername() != null && !target.getUsername().isBlank()) {
                        notifyUsernames.add(target.getUsername());
                    }
                });
            }
        }

        FriendshipEventDto syncEvent = new FriendshipEventDto("CONVERSATION_CREATED", creator.getId(), conversation.getId());
        for (String uname : notifyUsernames) {
            messagingTemplate.convertAndSend("/topic/friendships/" + uname, syncEvent);
        }

        return toResponse(conversation);
    }

    @Transactional
    public void deleteConversation(String currentUsername, Long conversationId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));
        Long actorUserId = currentUser.getId();

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cuộc hội thoại"));

        ConversationMember membership = memberRepository
                .findByConversation_IdAndUser_Id(conversationId, actorUserId)
                .orElseThrow(() -> new IllegalArgumentException("Bạn không phải thành viên của cuộc hội thoại này"));

        boolean isGroupCreatorOrAdmin = conversation.getType() == ConversationType.GROUP && (
                membership.getRole() == ConversationMemberRole.ADMIN ||
                (conversation.getCreatedBy() != null && conversation.getCreatedBy().getId().equals(actorUserId))
        );

        List<String> memberUsernames = memberRepository.findByConversation_Id(conversationId).stream()
                .map(m -> m.getUser() != null ? m.getUser().getUsername() : null)
                .filter(u -> u != null && !u.isBlank())
                .toList();

        if (conversation.getType() == ConversationType.PRIVATE || isGroupCreatorOrAdmin) {
            // Xóa conversation_members và hidden_messages trước để không vướng khóa ngoại
            memberRepository.deleteAllByConversationId(conversationId);
            hiddenMessageRepository.deleteAllByConversationId(conversationId);
            messageRepository.deleteAllByConversationId(conversationId);
            conversationRepository.deleteConversationById(conversationId);

            FriendshipEventDto syncEvent = new FriendshipEventDto("CONVERSATION_DELETED", actorUserId, conversationId);
            for (String uname : memberUsernames) {
                messagingTemplate.convertAndSend("/topic/friendships/" + uname, syncEvent);
            }
        } else {
            // Thành viên thường rời / xóa hội thoại nhóm khỏi danh sách của mình
            memberRepository.deleteByConversationIdAndUserId(conversationId, actorUserId);
            if (memberRepository.findByConversation_Id(conversationId).isEmpty()) {
                hiddenMessageRepository.deleteAllByConversationId(conversationId);
                messageRepository.deleteAllByConversationId(conversationId);
                conversationRepository.deleteConversationById(conversationId);
            } else {
                FriendshipEventDto syncEvent = new FriendshipEventDto("CONVERSATION_MEMBER_LEFT", actorUserId, conversationId);
                for (String uname : memberUsernames) {
                    messagingTemplate.convertAndSend("/topic/friendships/" + uname, syncEvent);
                }
            }
        }
    }

    private ConversationResponse toResponse(Conversation conversation) {
        return new ConversationResponse(
                conversation.getId(),
                conversation.getName(),
                conversation.getType(),
                conversation.getCreatedBy() != null
                        ? conversation.getCreatedBy().getId() : null,
                conversation.getCreatedAt() != null
                        ? conversation.getCreatedAt() : LocalDateTime.now()
        );
    }
}
