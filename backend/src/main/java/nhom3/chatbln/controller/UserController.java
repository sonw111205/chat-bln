package nhom3.chatbln.controller;

import jakarta.validation.Valid;
import nhom3.chatbln.dto.UpdatePresenceRequest;
import nhom3.chatbln.dto.UpdateProfileRequest;
import nhom3.chatbln.dto.UserProfileResponse;
import nhom3.chatbln.dto.UserSearchResponse;
import nhom3.chatbln.service.UserService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/me")
    public UserProfileResponse getCurrentUser(Authentication authentication) {
        return userService.getProfile(authentication.getName());
    }

    @PutMapping("/me")
    public ResponseEntity<UserProfileResponse> updateCurrentUser(
            @Valid @RequestBody UpdateProfileRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(userService.updateProfile(authentication.getName(), request));
    }

    @PutMapping("/me/presence")
    public ResponseEntity<UserProfileResponse> updateCurrentUserPresence(
            @Valid @RequestBody UpdatePresenceRequest request,
            Authentication authentication
    ) {
        return ResponseEntity.ok(
                userService.updatePresenceStatus(authentication.getName(), request.getPresenceStatus())
        );
    }

    @GetMapping("/search")
    public ResponseEntity<List<UserSearchResponse>> searchUsers(
            @RequestParam(defaultValue = "") String keyword,
            Authentication authentication) {

        List<UserSearchResponse> users =
                userService.searchUsers(
                        authentication.getName(),
                        keyword
                );

        return ResponseEntity.ok(users);
    }
}
