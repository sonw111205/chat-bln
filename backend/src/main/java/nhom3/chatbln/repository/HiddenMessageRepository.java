package nhom3.chatbln.repository;

import nhom3.chatbln.entity.HiddenMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface HiddenMessageRepository extends JpaRepository<HiddenMessage, Long> {

    boolean existsByUser_IdAndMessage_Id(Long userId, Long messageId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM HiddenMessage hm WHERE hm.message.id IN :msgIds")
    void deleteAllByMessageIds(@Param("msgIds") List<Long> messageIds);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM HiddenMessage hm WHERE hm.message.conversation.id = :convId")
    void deleteAllByConversationId(@Param("convId") Long conversationId);
}
