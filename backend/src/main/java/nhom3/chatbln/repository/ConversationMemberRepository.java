package nhom3.chatbln.repository;

import nhom3.chatbln.entity.ConversationMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface ConversationMemberRepository
        extends JpaRepository<ConversationMember, Long> {

    List<ConversationMember> findByUser_Id(Long userId);

    List<ConversationMember> findByConversation_Id(Long conversationId);

    boolean existsByConversation_IdAndUser_Id(
            Long conversationId,
            Long userId
    );
}