package nhom3.chatbln.controller;

import jakarta.validation.Valid;
import nhom3.chatbln.dto.DeleteMessagesRequest;
import nhom3.chatbln.dto.DeleteMessagesResponse;
import nhom3.chatbln.dto.MessageDto;
import nhom3.chatbln.dto.MessageHistoryResponse;
import nhom3.chatbln.dto.SendMessageRequest;
import nhom3.chatbln.service.MessageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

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
            Authentication authentication) {

        MessageHistoryResponse response = messageService.getMessageHistory(
                conversationId, authentication.getName(), before, limit);

        return ResponseEntity.ok(response);
    }

    @PostMapping("/{conversationId}/messages")
    public ResponseEntity<MessageDto> sendMessage(
            @PathVariable Long conversationId,
            @Valid @RequestBody SendMessageRequest request,
            Authentication authentication) {

        MessageDto message = messageService.sendMessage(
                authentication.getName(), conversationId, request);

        return ResponseEntity.status(HttpStatus.CREATED).body(message);
    }

    @PostMapping("/{conversationId}/messages/delete")
    public ResponseEntity<DeleteMessagesResponse> deleteMessagesBatch(
            @PathVariable Long conversationId,
            @Valid @RequestBody DeleteMessagesRequest request,
            Authentication authentication) {

        DeleteMessagesResponse response = messageService.deleteMessages(
                authentication.getName(),
                conversationId,
                request.getMessageIds(),
                request.getMode()
        );

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/{conversationId}/messages/{messageId}")
    public ResponseEntity<DeleteMessagesResponse> deleteSingleMessage(
            @PathVariable Long conversationId,
            @PathVariable Long messageId,
            @RequestParam(required = false, defaultValue = "FOR_ME") String mode,
            Authentication authentication) {

        DeleteMessagesResponse response = messageService.deleteMessages(
                authentication.getName(),
                conversationId,
                List.of(messageId),
                mode
        );

        return ResponseEntity.ok(response);
    }
}
