package nhom3.chatbln.repository;

import nhom3.chatbln.entity.GroupJoinRequest;
import nhom3.chatbln.entity.GroupJoinRequestStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface GroupJoinRequestRepository extends JpaRepository<GroupJoinRequest, Long> {

    List<GroupJoinRequest> findByConversation_IdAndStatusOrderByCreatedAtAsc(
            Long conversationId,
            GroupJoinRequestStatus status
    );

    Optional<GroupJoinRequest> findByConversation_IdAndUser_Id(
            Long conversationId,
            Long userId
    );

    long countByConversation_IdAndStatus(
            Long conversationId,
            GroupJoinRequestStatus status
    );

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("DELETE FROM GroupJoinRequest g WHERE g.conversation.id = :convId")
    void deleteAllByConversationId(@Param("convId") Long conversationId);
}
