package com.chatbln.repository;

import com.chatbln.entity.ConversationMember;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ConversationMemberRepository extends JpaRepository<ConversationMember, Long> {

    /** Kiểm tra user có phải member của conversation không */
    boolean existsByConversationIdAndUserId(Long conversationId, Long userId);

    /** Lấy membership record */
    Optional<ConversationMember> findByConversationIdAndUserId(Long conversationId, Long userId);

    /** Danh sách conversation IDs mà user tham gia */
    List<ConversationMember> findByUserId(Long userId);
}
