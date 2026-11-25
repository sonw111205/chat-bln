package nhom3.chatbln.service;

import nhom3.chatbln.dto.*;
import nhom3.chatbln.entity.*;
import nhom3.chatbln.repository.*;

import org.springframework.data.domain.PageRequest;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.*;

@Service
public class ConversationService {

    private static final String INVITE_ALPHABET = "abcdefghijklmnopqrstuvwxyz0123456789";
    private final SecureRandom secureRandom = new SecureRandom();

    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final GroupJoinRequestRepository groupJoinRequestRepository;
    private final UserRepository userRepository;
    private final FriendshipRepository friendshipRepository;
    private final MessageRepository messageRepository;
    private final HiddenMessageRepository hiddenMessageRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public ConversationService(
            ConversationRepository conversationRepository,
            ConversationMemberRepository memberRepository,
            GroupJoinRequestRepository groupJoinRequestRepository,
            UserRepository userRepository,
            FriendshipRepository friendshipRepository,
            MessageRepository messageRepository,
            HiddenMessageRepository hiddenMessageRepository,
            SimpMessagingTemplate messagingTemplate) {

        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
        this.groupJoinRequestRepository = groupJoinRequestRepository;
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
            String groupVisibility = null;
            String inviteCode = null;
            Integer pendingJoinRequestCount = 0;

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
                groupVisibility = conv.getGroupVisibility() != null
                        ? conv.getGroupVisibility().name()
                        : GroupVisibility.PUBLIC.name();
                inviteCode = conv.getInviteCode();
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

            ConversationMemberRole effectiveRole = resolveEffectiveGroupRole(conv, cm, allMembers);
            if (conv.getType() == ConversationType.GROUP &&
                    (effectiveRole == ConversationMemberRole.ADMIN || effectiveRole == ConversationMemberRole.DEPUTY)) {
                pendingJoinRequestCount = (int) groupJoinRequestRepository.countByConversation_IdAndStatus(
                        conv.getId(),
                        GroupJoinRequestStatus.PENDING
                );
            }

            itemResp.setCurrentUserRole(effectiveRole.name());
            itemResp.setGroupVisibility(groupVisibility);
            itemResp.setInviteCode(inviteCode);
            itemResp.setPendingJoinRequestCount(pendingJoinRequestCount);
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

    private ConversationMemberRole resolveEffectiveGroupRole(
            Conversation conv,
            ConversationMember cm,
            List<ConversationMember> allMembers
    ) {
        if (conv.getType() != ConversationType.GROUP) {
            return ConversationMemberRole.MEMBER;
        }
        if (cm.getRole() == ConversationMemberRole.ADMIN) {
            return ConversationMemberRole.ADMIN;
        }
        boolean hasExplicitAdmin = allMembers.stream()
                .anyMatch(m -> m.getRole() == ConversationMemberRole.ADMIN);
        if (!hasExplicitAdmin && conv.getCreatedBy() != null && cm.getUser() != null &&
                conv.getCreatedBy().getId().equals(cm.getUser().getId())) {
            return ConversationMemberRole.ADMIN;
        }
        return cm.getRole() != null ? cm.getRole() : ConversationMemberRole.MEMBER;
    }

    private int roleSortOrder(String role) {
        if ("ADMIN".equalsIgnoreCase(role)) return 0;
        if ("DEPUTY".equalsIgnoreCase(role)) return 1;
        return 2;
    }

    private List<GroupMemberDto> mapSortedGroupMembers(Conversation conv, List<ConversationMember> allMembers) {
        List<GroupMemberDto> dtos = new ArrayList<>();
        for (ConversationMember m : allMembers) {
            User u = m.getUser();
            if (u == null) continue;
            ConversationMemberRole effectiveRole = resolveEffectiveGroupRole(conv, m, allMembers);
            dtos.add(new GroupMemberDto(
                    u.getId(),
                    u.getUsername(),
                    u.getFullName(),
                    u.getAvatarUrl(),
                    effectiveRole.name(),
                    u.getEffectiveIsOnline(),
                    u.getEffectivePresenceStatus(),
                    u.getLastSeen(),
                    m.getJoinedAt()
            ));
        }
        dtos.sort(Comparator
                .comparingInt((GroupMemberDto d) -> roleSortOrder(d.getRole()))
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
        conversation.setGroupVisibility(null);
        conversation.setInviteCode(null);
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
            String currentUsername,
            String groupName,
            List<Long> memberIds,
            String rawVisibility
    ) {
        User creator = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        if (groupName == null || groupName.isBlank()) {
            throw new IllegalArgumentException("Tên nhóm không được để trống");
        }

        GroupVisibility visibility = parseGroupVisibility(rawVisibility);

        Conversation newConv = new Conversation();
        newConv.setType(ConversationType.GROUP);
        newConv.setName(groupName.trim());
        newConv.setGroupVisibility(visibility);
        newConv.setInviteCode(generateUniqueInviteCode());
        newConv.setCreatedBy(creator);
        final Conversation conversation = conversationRepository.save(newConv);

        ConversationMember adminMember = new ConversationMember();
        adminMember.setConversation(conversation);
        adminMember.setUser(creator);
        adminMember.setRole(ConversationMemberRole.ADMIN);
        memberRepository.save(adminMember);

        List<String> notifyUsernames = new ArrayList<>();
        if (memberIds != null) {
            Set<Long> addedUserIds = new HashSet<>();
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
    public ConversationResponse updateGroupVisibility(
            String currentUsername,
            Long conversationId,
            String rawVisibility
    ) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Conversation conv = requireGroupConversation(conversationId);
        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        ConversationMember callerMembership = findMembershipOrThrow(allMembers, currentUser.getId());

        if (resolveEffectiveGroupRole(conv, callerMembership, allMembers) != ConversationMemberRole.ADMIN) {
            throw new IllegalArgumentException("Chỉ Trưởng nhóm mới có quyền thay đổi chế độ nhóm Công khai / Riêng tư");
        }

        GroupVisibility nextVisibility = parseGroupVisibility(rawVisibility);
        conv.setGroupVisibility(nextVisibility);
        if (conv.getInviteCode() == null || conv.getInviteCode().isBlank()) {
            conv.setInviteCode(generateUniqueInviteCode());
        }
        Conversation saved = conversationRepository.save(conv);

        broadcastGroupEventToMembers(allMembers, "GROUP_VISIBILITY_UPDATED", currentUser.getId(), conversationId);
        return toResponse(saved);
    }

    @Transactional
    public Map<String, Object> regenerateInviteCode(String currentUsername, Long conversationId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Conversation conv = requireGroupConversation(conversationId);
        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        ConversationMember callerMembership = findMembershipOrThrow(allMembers, currentUser.getId());
        ConversationMemberRole callerRole = resolveEffectiveGroupRole(conv, callerMembership, allMembers);

        if (callerRole != ConversationMemberRole.ADMIN && callerRole != ConversationMemberRole.DEPUTY) {
            throw new IllegalArgumentException("Chỉ Trưởng nhóm hoặc Phó nhóm mới có quyền làm mới liên kết mời");
        }

        String nextCode = generateUniqueInviteCode();
        conv.setInviteCode(nextCode);
        if (conv.getGroupVisibility() == null) {
            conv.setGroupVisibility(GroupVisibility.PUBLIC);
        }
        conversationRepository.save(conv);

        broadcastGroupEventToMembers(allMembers, "GROUP_INVITE_UPDATED", currentUser.getId(), conversationId);

        Map<String, Object> resp = new LinkedHashMap<>();
        resp.put("conversationId", conversationId);
        resp.put("inviteCode", nextCode);
        resp.put("groupVisibility", conv.getGroupVisibility().name());
        return resp;
    }

    @Transactional
    public List<GroupMemberDto> updateMemberRole(
            String currentUsername,
            Long conversationId,
            Long targetUserId,
            String rawRole
    ) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Conversation conv = requireGroupConversation(conversationId);
        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        ConversationMember callerMembership = findMembershipOrThrow(allMembers, currentUser.getId());

        if (resolveEffectiveGroupRole(conv, callerMembership, allMembers) != ConversationMemberRole.ADMIN) {
            throw new IllegalArgumentException("Chỉ Trưởng nhóm mới có quyền bổ nhiệm hoặc gỡ Phó nhóm");
        }

        if (currentUser.getId().equals(targetUserId)) {
            throw new IllegalArgumentException("Bạn đang là Trưởng nhóm. Hãy dùng chức năng 'Đổi nhóm trưởng' nếu muốn chuyển quyền.");
        }

        ConversationMember targetMembership = allMembers.stream()
                .filter(m -> m.getUser() != null && m.getUser().getId().equals(targetUserId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Người dùng không thuộc nhóm trò chuyện này"));

        ConversationMemberRole nextRole;
        if ("DEPUTY".equalsIgnoreCase(rawRole != null ? rawRole.trim() : "")) {
            nextRole = ConversationMemberRole.DEPUTY;
        } else if ("MEMBER".equalsIgnoreCase(rawRole != null ? rawRole.trim() : "")) {
            nextRole = ConversationMemberRole.MEMBER;
        } else {
            throw new IllegalArgumentException("Vai trò cập nhật chỉ hỗ trợ DEPUTY (Phó nhóm) hoặc MEMBER (Thành viên)");
        }

        // Đảm bảo Trưởng nhóm hiện tại đã được ghi tường minh role = ADMIN trong DB
        if (callerMembership.getRole() != ConversationMemberRole.ADMIN) {
            callerMembership.setRole(ConversationMemberRole.ADMIN);
            memberRepository.save(callerMembership);
        }

        targetMembership.setRole(nextRole);
        memberRepository.save(targetMembership);

        broadcastGroupEventToMembers(allMembers, "GROUP_ROLE_UPDATED", currentUser.getId(), conversationId);
        return mapSortedGroupMembers(conv, allMembers);
    }

    @Transactional
    public List<GroupMemberDto> transferGroupLeadership(
            String currentUsername,
            Long conversationId,
            Long newLeaderUserId
    ) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Conversation conv = requireGroupConversation(conversationId);
        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        ConversationMember callerMembership = findMembershipOrThrow(allMembers, currentUser.getId());

        if (resolveEffectiveGroupRole(conv, callerMembership, allMembers) != ConversationMemberRole.ADMIN) {
            throw new IllegalArgumentException("Chỉ Trưởng nhóm hiện tại mới có quyền chuyển nhượng nhóm trưởng");
        }

        if (newLeaderUserId == null || currentUser.getId().equals(newLeaderUserId)) {
            throw new IllegalArgumentException("Vui lòng chọn một thành viên khác trong nhóm làm Trưởng nhóm mới");
        }

        ConversationMember targetMembership = allMembers.stream()
                .filter(m -> m.getUser() != null && m.getUser().getId().equals(newLeaderUserId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Người dùng được chọn không thuộc nhóm trò chuyện này"));

        for (ConversationMember m : allMembers) {
            if (m.getRole() == ConversationMemberRole.ADMIN && !m.getId().equals(targetMembership.getId())) {
                m.setRole(ConversationMemberRole.MEMBER);
                memberRepository.save(m);
            }
        }
        if (callerMembership.getRole() != ConversationMemberRole.MEMBER) {
            callerMembership.setRole(ConversationMemberRole.MEMBER);
            memberRepository.save(callerMembership);
        }

        targetMembership.setRole(ConversationMemberRole.ADMIN);
        memberRepository.save(targetMembership);

        broadcastGroupEventToMembers(allMembers, "GROUP_LEADER_CHANGED", currentUser.getId(), conversationId);
        return mapSortedGroupMembers(conv, allMembers);
    }

    @Transactional
    public GroupInvitePreviewResponse getInvitePreview(String currentUsernameOrNull, String rawCode) {
        String code = extractInviteCode(rawCode);
        Conversation conv = conversationRepository.findByInviteCode(code)
                .filter(c -> c.getType() == ConversationType.GROUP)
                .orElseThrow(() -> new IllegalArgumentException("Liên kết mời nhóm không tồn tại hoặc đã hết hiệu lực"));

        String visibility = conv.getGroupVisibility() != null
                ? conv.getGroupVisibility().name()
                : GroupVisibility.PUBLIC.name();

        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conv.getId());
        int memberCount = allMembers.size();
        boolean alreadyMember = false;
        String joinStatus = "NONE";

        if (currentUsernameOrNull != null && !currentUsernameOrNull.isBlank()) {
            Optional<User> userOpt = userRepository.findByUsername(currentUsernameOrNull);
            if (userOpt.isPresent()) {
                Long uid = userOpt.get().getId();
                alreadyMember = allMembers.stream()
                        .anyMatch(m -> m.getUser() != null && m.getUser().getId().equals(uid));
                if (alreadyMember) {
                    joinStatus = "MEMBER";
                } else {
                    Optional<GroupJoinRequest> reqOpt = groupJoinRequestRepository
                            .findByConversation_IdAndUser_Id(conv.getId(), uid);
                    if (reqOpt.isPresent() && reqOpt.get().getStatus() == GroupJoinRequestStatus.PENDING) {
                        joinStatus = "PENDING";
                    }
                }
            }
        }

        return new GroupInvitePreviewResponse(
                conv.getId(),
                conv.getName(),
                visibility,
                conv.getInviteCode(),
                memberCount,
                alreadyMember,
                joinStatus
        );
    }

    @Transactional
    public JoinGroupResponse joinGroupByInviteCode(String currentUsername, String rawCode) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        String code = extractInviteCode(rawCode);
        Conversation conv = conversationRepository.findByInviteCode(code)
                .filter(c -> c.getType() == ConversationType.GROUP)
                .orElseThrow(() -> new IllegalArgumentException("Liên kết mời nhóm không tồn tại hoặc đã hết hiệu lực"));

        GroupVisibility visibility = conv.getGroupVisibility() != null
                ? conv.getGroupVisibility()
                : GroupVisibility.PUBLIC;

        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conv.getId());
        boolean alreadyMember = allMembers.stream()
                .anyMatch(m -> m.getUser() != null && m.getUser().getId().equals(currentUser.getId()));

        if (alreadyMember) {
            return new JoinGroupResponse(
                    conv.getId(),
                    conv.getName(),
                    visibility.name(),
                    "ALREADY_MEMBER",
                    "Bạn đã là thành viên của nhóm \"" + conv.getName() + "\"."
            );
        }

        if (visibility == GroupVisibility.PUBLIC) {
            ConversationMember newMember = new ConversationMember();
            newMember.setConversation(conv);
            newMember.setUser(currentUser);
            newMember.setRole(ConversationMemberRole.MEMBER);
            memberRepository.save(newMember);

            groupJoinRequestRepository.findByConversation_IdAndUser_Id(conv.getId(), currentUser.getId())
                    .ifPresent(existingReq -> {
                        existingReq.setStatus(GroupJoinRequestStatus.APPROVED);
                        existingReq.setReviewedBy(currentUser);
                        groupJoinRequestRepository.save(existingReq);
                    });

            allMembers.add(newMember);
            broadcastGroupEventToMembers(allMembers, "GROUP_MEMBER_JOINED", currentUser.getId(), conv.getId());

            return new JoinGroupResponse(
                    conv.getId(),
                    conv.getName(),
                    visibility.name(),
                    "JOINED",
                    "Đã tham gia nhóm công khai \"" + conv.getName() + "\" thành công!"
            );
        }

        // Nhóm riêng tư (PRIVATE): cần Trưởng nhóm (ADMIN) hoặc Phó nhóm (DEPUTY) xác thực
        Optional<GroupJoinRequest> existingReqOpt = groupJoinRequestRepository
                .findByConversation_IdAndUser_Id(conv.getId(), currentUser.getId());

        if (existingReqOpt.isPresent()) {
            GroupJoinRequest existingReq = existingReqOpt.get();
            if (existingReq.getStatus() == GroupJoinRequestStatus.PENDING) {
                return new JoinGroupResponse(
                        conv.getId(),
                        conv.getName(),
                        visibility.name(),
                        "PENDING_APPROVAL",
                        "Yêu cầu tham gia nhóm \"" + conv.getName() + "\" đang chờ Trưởng nhóm hoặc Phó nhóm phê duyệt."
                );
            }
            existingReq.setStatus(GroupJoinRequestStatus.PENDING);
            existingReq.setReviewedBy(null);
            groupJoinRequestRepository.save(existingReq);
        } else {
            GroupJoinRequest joinReq = new GroupJoinRequest();
            joinReq.setConversation(conv);
            joinReq.setUser(currentUser);
            joinReq.setStatus(GroupJoinRequestStatus.PENDING);
            groupJoinRequestRepository.save(joinReq);
        }

        notifyGroupModerators(conv, allMembers, "GROUP_JOIN_REQUESTED", currentUser.getId());

        return new JoinGroupResponse(
                conv.getId(),
                conv.getName(),
                visibility.name(),
                "PENDING_APPROVAL",
                "Đã gửi yêu cầu tham gia nhóm riêng \"" + conv.getName() + "\". Vui lòng chờ Trưởng nhóm hoặc Phó nhóm xác thực!"
        );
    }

    @Transactional(readOnly = true)
    public List<GroupJoinRequestDto> getPendingJoinRequests(String currentUsername, Long conversationId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Conversation conv = requireGroupConversation(conversationId);
        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        ConversationMember callerMembership = findMembershipOrThrow(allMembers, currentUser.getId());
        ConversationMemberRole callerRole = resolveEffectiveGroupRole(conv, callerMembership, allMembers);

        if (callerRole != ConversationMemberRole.ADMIN && callerRole != ConversationMemberRole.DEPUTY) {
            throw new IllegalArgumentException("Chỉ Trưởng nhóm hoặc Phó nhóm mới xem được danh sách yêu cầu tham gia");
        }

        return groupJoinRequestRepository
                .findByConversation_IdAndStatusOrderByCreatedAtAsc(conversationId, GroupJoinRequestStatus.PENDING)
                .stream()
                .map(this::toJoinRequestDto)
                .toList();
    }

    @Transactional
    public GroupJoinRequestDto reviewJoinRequest(
            String currentUsername,
            Long conversationId,
            Long requestId,
            boolean approve
    ) {
        User reviewer = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Conversation conv = requireGroupConversation(conversationId);
        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        ConversationMember callerMembership = findMembershipOrThrow(allMembers, reviewer.getId());
        ConversationMemberRole callerRole = resolveEffectiveGroupRole(conv, callerMembership, allMembers);

        if (callerRole != ConversationMemberRole.ADMIN && callerRole != ConversationMemberRole.DEPUTY) {
            throw new IllegalArgumentException("Chỉ Trưởng nhóm hoặc Phó nhóm mới được xác thực yêu cầu tham gia");
        }

        GroupJoinRequest joinReq = groupJoinRequestRepository.findById(requestId)
                .filter(r -> r.getConversation() != null && r.getConversation().getId().equals(conversationId))
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy yêu cầu tham gia nhóm"));

        if (joinReq.getStatus() != GroupJoinRequestStatus.PENDING) {
            throw new IllegalArgumentException("Yêu cầu tham gia này đã được xử lý trước đó");
        }

        User requester = joinReq.getUser();
        String requesterUsername = requester != null ? requester.getUsername() : null;

        if (approve) {
            joinReq.setStatus(GroupJoinRequestStatus.APPROVED);
            joinReq.setReviewedBy(reviewer);
            groupJoinRequestRepository.save(joinReq);

            if (requester != null && !memberRepository.existsByConversation_IdAndUser_Id(conversationId, requester.getId())) {
                ConversationMember added = new ConversationMember();
                added.setConversation(conv);
                added.setUser(requester);
                added.setRole(ConversationMemberRole.MEMBER);
                memberRepository.save(added);
                allMembers.add(added);
            }

            broadcastGroupEventToMembers(allMembers, "GROUP_JOIN_APPROVED", reviewer.getId(), conversationId);
            if (requesterUsername != null && !requesterUsername.isBlank()) {
                messagingTemplate.convertAndSend(
                        "/topic/friendships/" + requesterUsername,
                        new FriendshipEventDto("GROUP_JOIN_APPROVED", reviewer.getId(), conversationId)
                );
            }
        } else {
            joinReq.setStatus(GroupJoinRequestStatus.REJECTED);
            joinReq.setReviewedBy(reviewer);
            groupJoinRequestRepository.save(joinReq);

            notifyGroupModerators(conv, allMembers, "GROUP_JOIN_REJECTED", reviewer.getId());
            if (requesterUsername != null && !requesterUsername.isBlank()) {
                messagingTemplate.convertAndSend(
                        "/topic/friendships/" + requesterUsername,
                        new FriendshipEventDto("GROUP_JOIN_REJECTED", reviewer.getId(), conversationId)
                );
            }
        }

        return toJoinRequestDto(joinReq);
    }

    @Transactional
    public void deleteConversation(String currentUsername, Long conversationId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));
        Long actorUserId = currentUser.getId();

        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy cuộc hội thoại"));

        List<ConversationMember> allMembers = memberRepository.findByConversation_Id(conversationId);
        ConversationMember membership = findMembershipOrThrow(allMembers, actorUserId);

        boolean isGroupAdmin = conversation.getType() == ConversationType.GROUP &&
                resolveEffectiveGroupRole(conversation, membership, allMembers) == ConversationMemberRole.ADMIN;

        List<String> memberUsernames = allMembers.stream()
                .map(m -> m.getUser() != null ? m.getUser().getUsername() : null)
                .filter(u -> u != null && !u.isBlank())
                .toList();

        if (conversation.getType() == ConversationType.PRIVATE || isGroupAdmin) {
            groupJoinRequestRepository.deleteAllByConversationId(conversationId);
            memberRepository.deleteAllByConversationId(conversationId);
            hiddenMessageRepository.deleteAllByConversationId(conversationId);
            messageRepository.deleteAllByConversationId(conversationId);
            conversationRepository.deleteConversationById(conversationId);

            FriendshipEventDto syncEvent = new FriendshipEventDto("CONVERSATION_DELETED", actorUserId, conversationId);
            for (String uname : memberUsernames) {
                messagingTemplate.convertAndSend("/topic/friendships/" + uname, syncEvent);
            }
        } else {
            memberRepository.deleteByConversationIdAndUserId(conversationId, actorUserId);
            if (memberRepository.findByConversation_Id(conversationId).isEmpty()) {
                groupJoinRequestRepository.deleteAllByConversationId(conversationId);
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

    private Conversation requireGroupConversation(Long conversationId) {
        Conversation conv = conversationRepository.findById(conversationId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy nhóm trò chuyện"));
        if (conv.getType() != ConversationType.GROUP) {
            throw new IllegalArgumentException("Thao tác này chỉ áp dụng cho nhóm trò chuyện");
        }
        return conv;
    }

    private ConversationMember findMembershipOrThrow(List<ConversationMember> allMembers, Long userId) {
        return allMembers.stream()
                .filter(m -> m.getUser() != null && m.getUser().getId().equals(userId))
                .findFirst()
                .orElseThrow(() -> new IllegalArgumentException("Bạn không phải thành viên của cuộc hội thoại này"));
    }

    private GroupVisibility parseGroupVisibility(String rawVisibility) {
        if (rawVisibility != null && "PRIVATE".equalsIgnoreCase(rawVisibility.trim())) {
            return GroupVisibility.PRIVATE;
        }
        return GroupVisibility.PUBLIC;
    }

    private String generateUniqueInviteCode() {
        for (int attempt = 0; attempt < 20; attempt++) {
            StringBuilder sb = new StringBuilder("grp_");
            for (int i = 0; i < 10; i++) {
                sb.append(INVITE_ALPHABET.charAt(secureRandom.nextInt(INVITE_ALPHABET.length())));
            }
            String candidate = sb.toString();
            if (!conversationRepository.existsByInviteCode(candidate)) {
                return candidate;
            }
        }
        return "grp_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
    }

    private String extractInviteCode(String rawInput) {
        if (rawInput == null || rawInput.isBlank()) {
            throw new IllegalArgumentException("Mã hoặc liên kết mời nhóm không được để trống");
        }
        String trimmed = rawInput.trim();
        int joinIdx = trimmed.lastIndexOf("/join/");
        if (joinIdx >= 0) {
            trimmed = trimmed.substring(joinIdx + "/join/".length());
        }
        int qIdx = trimmed.indexOf('?');
        if (qIdx >= 0) {
            trimmed = trimmed.substring(0, qIdx);
        }
        int hashIdx = trimmed.indexOf('#');
        if (hashIdx >= 0) {
            trimmed = trimmed.substring(0, hashIdx);
        }
        while (trimmed.endsWith("/")) {
            trimmed = trimmed.substring(0, trimmed.length() - 1);
        }
        if (trimmed.isBlank()) {
            throw new IllegalArgumentException("Mã liên kết mời nhóm không hợp lệ");
        }
        return trimmed;
    }

    private void broadcastGroupEventToMembers(
            List<ConversationMember> members,
            String eventType,
            Long actorUserId,
            Long conversationId
    ) {
        FriendshipEventDto ev = new FriendshipEventDto(eventType, actorUserId, conversationId);
        Set<String> sent = new HashSet<>();
        for (ConversationMember m : members) {
            if (m.getUser() != null && m.getUser().getUsername() != null && !m.getUser().getUsername().isBlank()) {
                if (sent.add(m.getUser().getUsername())) {
                    messagingTemplate.convertAndSend("/topic/friendships/" + m.getUser().getUsername(), ev);
                }
            }
        }
    }

    private void notifyGroupModerators(
            Conversation conv,
            List<ConversationMember> allMembers,
            String eventType,
            Long actorUserId
    ) {
        FriendshipEventDto ev = new FriendshipEventDto(eventType, actorUserId, conv.getId());
        Set<String> sent = new HashSet<>();
        for (ConversationMember m : allMembers) {
            ConversationMemberRole role = resolveEffectiveGroupRole(conv, m, allMembers);
            if ((role == ConversationMemberRole.ADMIN || role == ConversationMemberRole.DEPUTY) &&
                    m.getUser() != null && m.getUser().getUsername() != null && !m.getUser().getUsername().isBlank()) {
                if (sent.add(m.getUser().getUsername())) {
                    messagingTemplate.convertAndSend("/topic/friendships/" + m.getUser().getUsername(), ev);
                }
            }
        }
    }

    private GroupJoinRequestDto toJoinRequestDto(GroupJoinRequest r) {
        User u = r.getUser();
        return new GroupJoinRequestDto(
                r.getId(),
                r.getConversation() != null ? r.getConversation().getId() : null,
                u != null ? u.getId() : null,
                u != null ? u.getUsername() : null,
                u != null ? u.getFullName() : null,
                u != null ? u.getAvatarUrl() : null,
                r.getStatus() != null ? r.getStatus().name() : "PENDING",
                r.getCreatedAt() != null ? r.getCreatedAt() : LocalDateTime.now()
        );
    }

    private ConversationResponse toResponse(Conversation conversation) {
        return new ConversationResponse(
                conversation.getId(),
                conversation.getName(),
                conversation.getType(),
                conversation.getGroupVisibility() != null ? conversation.getGroupVisibility().name() : null,
                conversation.getInviteCode(),
                conversation.getCreatedBy() != null
                        ? conversation.getCreatedBy().getId() : null,
                conversation.getCreatedAt() != null
                        ? conversation.getCreatedAt() : LocalDateTime.now()
        );
    }
}
