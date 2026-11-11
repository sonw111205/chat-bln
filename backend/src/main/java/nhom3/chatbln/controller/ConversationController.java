package nhom3.chatbln.controller;

import nhom3.chatbln.dto.ConversationResponse;
import nhom3.chatbln.dto.CreatePrivateConversationRequest;
import nhom3.chatbln.service.ConversationService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/conversations")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(
            ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @PostMapping("/private")
    public ResponseEntity<ConversationResponse> createPrivateConversation(
            @Valid @RequestBody CreatePrivateConversationRequest request,
            Authentication authentication) {

        ConversationResponse response =
                conversationService.createPrivateConversation(
                        authentication.getName(),
                        request.getTargetUserId()
                );

        return ResponseEntity.ok(response);
    }
}