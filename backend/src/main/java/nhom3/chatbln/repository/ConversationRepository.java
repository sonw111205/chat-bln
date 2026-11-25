package nhom3.chatbln.repository;

import nhom3.chatbln.entity.Conversation;
import nhom3.chatbln.entity.ConversationType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface ConversationRepository
        extends JpaRepository<Conversation, Long> {

    @Query("""
        SELECT c FROM Conversation c
        WHERE c.type = :type
        AND EXISTS (
            SELECT cm1 FROM ConversationMember cm1
            WHERE cm1.conversation = c
            AND cm1.user.id = :userId1
        )
        AND EXISTS (
            SELECT cm2 FROM ConversationMember cm2
            WHERE cm2.conversation = c
            AND cm2.user.id = :userId2
        )
        """)
    Optional<Conversation> findPrivateConversationBetweenUsers(
            @Param("type") ConversationType type,
            @Param("userId1") Long userId1,
            @Param("userId2") Long userId2
    );

    Optional<Conversation> findByInviteCode(String inviteCode);

    boolean existsByInviteCode(String inviteCode);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Conversation c WHERE c.id = :convId")
    void deleteConversationById(@Param("convId") Long conversationId);
}
