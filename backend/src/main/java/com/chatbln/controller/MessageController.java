package com.chatbln.controller;

import com.chatbln.dto.MessageHistoryResponse;
import com.chatbln.service.MessageService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

/**
 * REST API cho tin nhắn.
 *
 * Endpoint lịch sử tin nhắn:
 *   GET /api/conversations/{conversationId}/messages
 *       ?before={messageId}    (cursor, optional)
 *       &limit={number}        (default 30, max 100)
 *
 * Header bắt buộc (TV1 cấu hình Spring Security parse):
 *   X-User-Id: {userId}   hoặc dùng Principal từ JWT
 *
 * Tạm dùng X-User-Id header. Khi TV1 tích hợp JWT xong,
 * đổi sang lấy userId từ SecurityContextHolder.
 */
@RestController
@RequestMapping("/api/conversations")
public class MessageController {

    private final MessageService messageService;

    public MessageController(MessageService messageService) {
        this.messageService = messageService;
    }

    @GetMapping("/{conversationId}/messages")
    public ResponseEntity<MessageHistoryResponse> getMessageHistory(
            @PathVariable Long conversationId,
            @RequestParam(required = false) Long before,
            @RequestParam(required = false, defaultValue = "30") Integer limit,
            @RequestHeader(value = "X-User-Id") Long requesterId) {

        MessageHistoryResponse response = messageService.getMessageHistory(
                conversationId, requesterId, before, limit);

        return ResponseEntity.ok(response);
    }
}
