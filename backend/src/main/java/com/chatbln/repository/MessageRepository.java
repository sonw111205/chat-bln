package com.chatbln.repository;

import com.chatbln.entity.Message;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MessageRepository extends JpaRepository<Message, Long> {

    /**
     * Lấy tin nhắn mới nhất trong conversation (lần đầu load).
     * Sắp xếp id DESC → lấy N tin mới nhất, frontend đảo lại hiển thị.
     */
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

    /**
     * Cursor-based: lấy tin nhắn cũ hơn beforeId (scroll lên load thêm).
     */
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
}
