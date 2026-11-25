package nhom3.chatbln.controller;

import nhom3.chatbln.dto.*;
import nhom3.chatbln.service.ConversationService;

import jakarta.validation.Valid;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/conversations")
public class ConversationController {

    private final ConversationService conversationService;

    public ConversationController(ConversationService conversationService) {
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
                        request.getMemberIds(),
                        request.getGroupVisibility()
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

    @PutMapping("/{conversationId}/visibility")
    public ResponseEntity<ConversationResponse> updateGroupVisibility(
            @PathVariable Long conversationId,
            @Valid @RequestBody UpdateGroupVisibilityRequest request,
            Authentication authentication) {

        ConversationResponse response =
                conversationService.updateGroupVisibility(
                        authentication.getName(),
                        conversationId,
                        request.getGroupVisibility()
                );

        return ResponseEntity.ok(response);
    }

    @PostMapping("/{conversationId}/invite-code/regenerate")
    public ResponseEntity<Map<String, Object>> regenerateInviteCode(
            @PathVariable Long conversationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.regenerateInviteCode(authentication.getName(), conversationId)
        );
    }

    @PutMapping("/{conversationId}/members/{targetUserId}/role")
    public ResponseEntity<List<GroupMemberDto>> updateMemberRole(
            @PathVariable Long conversationId,
            @PathVariable Long targetUserId,
            @Valid @RequestBody UpdateMemberRoleRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.updateMemberRole(
                        authentication.getName(),
                        conversationId,
                        targetUserId,
                        request.getRole()
                )
        );
    }

    @PutMapping("/{conversationId}/leader")
    public ResponseEntity<List<GroupMemberDto>> transferGroupLeadership(
            @PathVariable Long conversationId,
            @Valid @RequestBody TransferGroupLeaderRequest request,
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.transferGroupLeadership(
                        authentication.getName(),
                        conversationId,
                        request.getNewLeaderUserId()
                )
        );
    }

    @GetMapping("/invite/{inviteCode}")
    public ResponseEntity<GroupInvitePreviewResponse> getInvitePreview(
            @PathVariable String inviteCode,
            Authentication authentication) {

        String currentUsername = (authentication != null && authentication.isAuthenticated()
                && !"anonymousUser".equals(authentication.getName()))
                ? authentication.getName()
                : null;

        return ResponseEntity.ok(
                conversationService.getInvitePreview(currentUsername, inviteCode)
        );
    }

    @PostMapping("/join/{inviteCode}")
    public ResponseEntity<JoinGroupResponse> joinGroupByInviteCode(
            @PathVariable String inviteCode,
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.joinGroupByInviteCode(authentication.getName(), inviteCode)
        );
    }

    @GetMapping("/{conversationId}/join-requests")
    public ResponseEntity<List<GroupJoinRequestDto>> getPendingJoinRequests(
            @PathVariable Long conversationId,
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.getPendingJoinRequests(authentication.getName(), conversationId)
        );
    }

    @PutMapping("/{conversationId}/join-requests/{requestId}/approve")
    public ResponseEntity<GroupJoinRequestDto> approveJoinRequest(
            @PathVariable Long conversationId,
            @PathVariable Long requestId,
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.reviewJoinRequest(authentication.getName(), conversationId, requestId, true)
        );
    }

    @PutMapping("/{conversationId}/join-requests/{requestId}/reject")
    public ResponseEntity<GroupJoinRequestDto> rejectJoinRequest(
            @PathVariable Long conversationId,
            @PathVariable Long requestId,
            Authentication authentication) {

        return ResponseEntity.ok(
                conversationService.reviewJoinRequest(authentication.getName(), conversationId, requestId, false)
        );
    }

    @DeleteMapping("/{conversationId}")
    public ResponseEntity<Map<String, Object>> deleteConversation(
            @PathVariable Long conversationId,
            Authentication authentication) {

        conversationService.deleteConversation(authentication.getName(), conversationId);

        return ResponseEntity.ok(Map.of(
                "deleted", true,
                "conversationId", conversationId
        ));
    }
}
