package nhom3.chatbln.repository;

import nhom3.chatbln.entity.Message;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    @Query("""
        SELECT m FROM Message m
        JOIN FETCH m.sender
        WHERE m.conversation.id = :convId
        ORDER BY m.id DESC
    """)
    List<Message> findLatestMessages(
        @Param("convId") Long conversationId,
        Pageable pageable
    );

    @Query("""
        SELECT m FROM Message m
        JOIN FETCH m.sender
        WHERE m.conversation.id = :convId
          AND NOT EXISTS (
              SELECT 1 FROM HiddenMessage hm
              WHERE hm.message.id = m.id
                AND hm.user.id = :userId
          )
        ORDER BY m.id DESC
    """)
    List<Message> findLatestMessagesVisibleToUser(
        @Param("convId") Long conversationId,
        @Param("userId") Long userId,
        Pageable pageable
    );

    @Query("""
        SELECT m FROM Message m
        JOIN FETCH m.sender
        WHERE m.conversation.id = :convId
          AND m.id < :beforeId
        ORDER BY m.id DESC
    """)
    List<Message> findMessagesBefore(
        @Param("convId") Long conversationId,
        @Param("beforeId") Long beforeId,
        Pageable pageable
    );

    @Query("""
        SELECT m FROM Message m
        JOIN FETCH m.sender
        WHERE m.conversation.id = :convId
          AND m.id < :beforeId
          AND NOT EXISTS (
              SELECT 1 FROM HiddenMessage hm
              WHERE hm.message.id = m.id
                AND hm.user.id = :userId
          )
        ORDER BY m.id DESC
    """)
    List<Message> findMessagesBeforeVisibleToUser(
        @Param("convId") Long conversationId,
        @Param("userId") Long userId,
        @Param("beforeId") Long beforeId,
        Pageable pageable
    );

    List<Message> findByIdInAndConversation_Id(List<Long> ids, Long conversationId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Message m WHERE m.id IN :ids AND m.conversation.id = :convId")
    void deleteByIdsAndConversationId(
        @Param("ids") List<Long> ids,
        @Param("convId") Long conversationId
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM Message m WHERE m.conversation.id = :convId")
    void deleteAllByConversationId(@Param("convId") Long conversationId);
}
