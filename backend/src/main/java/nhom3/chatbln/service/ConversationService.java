package nhom3.chatbln.service;

import nhom3.chatbln.dto.ConversationResponse;
import nhom3.chatbln.entity.*;
import nhom3.chatbln.repository.*;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class ConversationService {

    private final ConversationRepository conversationRepository;
    private final ConversationMemberRepository memberRepository;
    private final UserRepository userRepository;
    private final FriendshipRepository friendshipRepository;

    public ConversationService(
            ConversationRepository conversationRepository,
            ConversationMemberRepository memberRepository,
            UserRepository userRepository,
            FriendshipRepository friendshipRepository) {

        this.conversationRepository = conversationRepository;
        this.memberRepository = memberRepository;
        this.userRepository = userRepository;
        this.friendshipRepository = friendshipRepository;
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

    private ConversationResponse toResponse(Conversation conversation) {
        return new ConversationResponse(
                conversation.getId(),
                conversation.getName(),
                conversation.getType(),
                conversation.getCreatedBy() != null
                        ? conversation.getCreatedBy().getId() : null,
                conversation.getCreatedAt()
        );
    }
}