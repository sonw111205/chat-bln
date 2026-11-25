package nhom3.chatbln.controller;

import jakarta.validation.Valid;
import nhom3.chatbln.dto.AuthResponse;
import nhom3.chatbln.dto.ForgotPasswordOtpRequest;
import nhom3.chatbln.dto.LoginRequest;
import nhom3.chatbln.dto.RegisterRequest;
import nhom3.chatbln.dto.ResetPasswordRequest;
import nhom3.chatbln.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<AuthResponse> register(
            @Valid @RequestBody RegisterRequest request
    ) {
        AuthResponse response = authService.register(request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @PostMapping("/login")
    public ResponseEntity<AuthResponse> login(
            @Valid @RequestBody LoginRequest request
    ) {
        AuthResponse response = authService.login(
                request.getUsername(),
                request.getPassword()
        );

        return ResponseEntity.ok(response);
    }

    @PostMapping("/logout")
    public ResponseEntity<Map<String, String>> logout(Authentication authentication) {
        if (authentication != null && authentication.getName() != null) {
            authService.logout(authentication.getName());
        }
        return ResponseEntity.ok(Map.of("status", "logged_out"));
    }

    @PostMapping("/forgot-password/request")
    public ResponseEntity<Map<String, String>> requestPasswordResetOtp(
            @Valid @RequestBody ForgotPasswordOtpRequest request
    ) {
        return ResponseEntity.ok(authService.requestPasswordResetOtp(request.getEmail()));
    }

    @PostMapping("/forgot-password/verify")
    public ResponseEntity<Map<String, Object>> verifyPasswordResetOtp(
            @RequestBody Map<String, String> body
    ) {
        authService.verifyPasswordResetOtp(body.get("email"), body.get("otp"));
        return ResponseEntity.ok(Map.of("verified", true));
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<Map<String, Object>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        authService.resetPasswordWithOtp(
                request.getEmail(),
                request.getOtp(),
                request.getNewPassword()
        );
        return ResponseEntity.ok(Map.of("reset", true));
    }
}
