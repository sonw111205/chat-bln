package nhom3.chatbln.controller;

import jakarta.validation.Valid;
import nhom3.chatbln.dto.FriendRequestDto;
import nhom3.chatbln.dto.FriendResponse;
import nhom3.chatbln.dto.FriendshipResponse;
import nhom3.chatbln.entity.Friendship;
import nhom3.chatbln.service.FriendshipService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/friends")
public class FriendshipController {

    private final FriendshipService friendshipService;

    public FriendshipController(FriendshipService friendshipService) {
        this.friendshipService = friendshipService;
    }

    @PostMapping("/request")
    public ResponseEntity<FriendshipResponse> sendRequest(
            @Valid @RequestBody FriendRequestDto request,
            Authentication authentication
    ) {
        Friendship friendship = friendshipService.sendRequest(
                authentication.getName(),
                request.getTargetUserId()
        );

        return ResponseEntity.status(HttpStatus.CREATED)
                .body(toResponse(friendship));
    }

    @PutMapping("/{id}/accept")
    public ResponseEntity<FriendshipResponse> acceptRequest(
            @PathVariable Long id,
            Authentication authentication
    ) {
        Friendship friendship = friendshipService.acceptRequest(
                authentication.getName(),
                id
        );

        return ResponseEntity.ok(toResponse(friendship));
    }

    @PutMapping("/{id}/reject")
    public ResponseEntity<FriendshipResponse> rejectRequest(
            @PathVariable Long id,
            Authentication authentication
    ) {
        Friendship friendship = friendshipService.rejectRequest(
                authentication.getName(),
                id
        );

        return ResponseEntity.ok(toResponse(friendship));
    }

    private FriendshipResponse toResponse(Friendship friendship) {
        return new FriendshipResponse(
                friendship.getId(),
                friendship.getRequester().getId(),
                friendship.getRequester().getUsername(),
                friendship.getRequester().getFullName(),
                friendship.getRequester().getAvatarUrl(),
                friendship.getAddressee().getId(),
                friendship.getAddressee().getUsername(),
                friendship.getAddressee().getFullName(),
                friendship.getAddressee().getAvatarUrl(),
                friendship.getStatus(),
                friendship.getCreatedAt()
        );
    }

    @GetMapping("/requests/received")
    public ResponseEntity<java.util.List<FriendshipResponse>> getReceivedRequests(
            Authentication authentication
    ) {
        var friendships = friendshipService.getReceivedRequests(
                authentication.getName()
        );

        var response = friendships.stream()
                .map(this::toResponse)
                .toList();

        return ResponseEntity.ok(response);
    }

    @GetMapping
    public ResponseEntity<List<FriendResponse>> getFriends(
            Authentication authentication) {

        List<FriendResponse> friends =
                friendshipService.getFriends(authentication.getName());

        return ResponseEntity.ok(friends);
    }

    @GetMapping("/requests/sent")
    public ResponseEntity<List<FriendshipResponse>> getSentRequests(
            Authentication authentication) {

        List<FriendshipResponse> response =
                friendshipService.getSentRequests(authentication.getName())
                        .stream()
                        .map(this::toResponse)
                        .toList();

        return ResponseEntity.ok(response);
    }

    @DeleteMapping("/requests/{id}")
    public ResponseEntity<java.util.Map<String, Object>> cancelSentRequest(
            @PathVariable Long id,
            Authentication authentication) {

        friendshipService.cancelSentRequest(authentication.getName(), id);

        return ResponseEntity.ok(java.util.Map.of(
                "cancelled", true,
                "friendshipId", id
        ));
    }

    @DeleteMapping("/{targetUserId}")
    public ResponseEntity<java.util.Map<String, Object>> unfriend(
            @PathVariable Long targetUserId,
            Authentication authentication) {

        friendshipService.unfriend(authentication.getName(), targetUserId);

        return ResponseEntity.ok(java.util.Map.of(
                "unfriended", true,
                "targetUserId", targetUserId
        ));
    }
}