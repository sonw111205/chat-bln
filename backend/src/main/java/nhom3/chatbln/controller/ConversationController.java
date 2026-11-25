package nhom3.chatbln.controller;

import nhom3.chatbln.dto.ConversationItemResponse;
import nhom3.chatbln.dto.ConversationResponse;
import nhom3.chatbln.dto.CreateGroupConversationRequest;
import nhom3.chatbln.dto.CreatePrivateConversationRequest;
import nhom3.chatbln.dto.GroupMemberDto;
import nhom3.chatbln.service.ConversationService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/conversations")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(
            ConversationService conversationService) {
        this.conversationService = conversationService;
    }

    @GetMapping
    public ResponseEntity<List<ConversationItemResponse>> getUserConversations(
            Authentication authentication) {

        List<ConversationItemResponse> conversations =
                conversationService.getUserConversations(authentication.getName());

        return ResponseEntity.ok(conversations);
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

    @PostMapping("/group")
    public ResponseEntity<ConversationResponse> createGroupConversation(
            @Valid @RequestBody CreateGroupConversationRequest request,
            Authentication authentication) {

        ConversationResponse response =
                conversationService.createGroupConversation(
                        authentication.getName(),
                        request.getName(),
                        request.getMemberIds()
                );

        return ResponseEntity.ok(response);
    }

    @GetMapping("/{conversationId}/members")
    public ResponseEntity<List<GroupMemberDto>> getConversationMembers(
            @PathVariable Long conversationId,
            Authentication authentication) {

        List<GroupMemberDto> members =
                conversationService.getConversationMembers(authentication.getName(), conversationId);

        return ResponseEntity.ok(members);
    }

    @DeleteMapping("/{conversationId}")
    public ResponseEntity<java.util.Map<String, Object>> deleteConversation(
            @PathVariable Long conversationId,
            Authentication authentication) {

        conversationService.deleteConversation(authentication.getName(), conversationId);

        return ResponseEntity.ok(java.util.Map.of(
                "deleted", true,
                "conversationId", conversationId
        ));
    }
}
