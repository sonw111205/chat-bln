package com.chatbln.repository;

import com.chatbln.entity.Conversation;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface ConversationRepository extends JpaRepository<Conversation, Long> {

    /**
     * Tìm cuộc hội thoại PRIVATE giữa 2 user.
     * Trả về conversation nếu cả 2 user đều là member và type='PRIVATE'.
     */
    @Query("""
        SELECT c FROM Conversation c
        WHERE c.type = 'PRIVATE'
          AND c.id IN (
              SELECT cm1.conversation.id
              FROM ConversationMember cm1
              WHERE cm1.user.id = :userA
          )
          AND c.id IN (
              SELECT cm2.conversation.id
              FROM ConversationMember cm2
              WHERE cm2.user.id = :userB
          )
    """)
    Optional<Conversation> findPrivateConversation(
        @Param("userA") Long userAId,
        @Param("userB") Long userBId
    );
}
