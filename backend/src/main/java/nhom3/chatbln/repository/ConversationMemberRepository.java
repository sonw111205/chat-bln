package nhom3.chatbln.repository;

import nhom3.chatbln.entity.ConversationMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface ConversationMemberRepository
        extends JpaRepository<ConversationMember, Long> {

    List<ConversationMember> findByUser_Id(Long userId);

    List<ConversationMember> findByConversation_Id(Long conversationId);

    Optional<ConversationMember> findByConversation_IdAndUser_Id(
            Long conversationId,
            Long userId
    );

    boolean existsByConversation_IdAndUser_Id(
            Long conversationId,
            Long userId
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM ConversationMember cm WHERE cm.conversation.id = :convId")
    void deleteAllByConversationId(@Param("convId") Long conversationId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM ConversationMember cm WHERE cm.conversation.id = :convId AND cm.user.id = :userId")
    void deleteByConversationIdAndUserId(
            @Param("convId") Long conversationId,
            @Param("userId") Long userId
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("UPDATE ConversationMember cm SET cm.lastReadMessageId = null WHERE cm.lastReadMessageId IN :msgIds")
    void clearLastReadForMessages(@Param("msgIds") List<Long> messageIds);
}