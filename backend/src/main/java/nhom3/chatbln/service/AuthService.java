package nhom3.chatbln.service;

import nhom3.chatbln.dto.AuthResponse;
import nhom3.chatbln.dto.PresenceEvent;
import nhom3.chatbln.dto.RegisterRequest;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.UserRepository;
import nhom3.chatbln.security.JwtService;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SimpMessagingTemplate messagingTemplate;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.messagingTemplate = messagingTemplate;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String username = request.getUsername();
        String rawPassword = request.getPassword();
        String fullName = request.getFullName();

        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("Tên đăng nhập không được để trống");
        }

        if (userRepository.existsByUsername(username.trim())) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại");
        }

        if (request.getEmail() != null && !request.getEmail().isBlank()
                && userRepository.existsByEmailIgnoreCase(request.getEmail().trim())) {
            throw new IllegalArgumentException("Địa chỉ email này đã được sử dụng");
        }

        if (rawPassword == null || rawPassword.length() < 6
                || rawPassword.length() > 72) {
            throw new IllegalArgumentException("Mật khẩu phải từ 6 đến 72 ký tự");
        }

        if (fullName == null || fullName.isBlank()) {
            throw new IllegalArgumentException("Họ tên không được để trống");
        }

        User user = new User();
        user.setUsername(username.trim());
        user.setPassword(passwordEncoder.encode(rawPassword));
        user.setFullName(fullName.trim());
        user.setEmail(request.getEmail() != null && !request.getEmail().isBlank() ? request.getEmail().trim() : null);
        user.setPhone(request.getPhone() != null && !request.getPhone().isBlank() ? request.getPhone().trim() : null);
        user.setGender(request.getGender() != null && !request.getGender().isBlank() ? request.getGender().trim() : "Khác");
        user.setDob(request.getDob());
        user.setBio(request.getBio() != null && !request.getBio().isBlank() ? request.getBio().trim() : null);
        user.setIsOnline(false);

        User savedUser = userRepository.save(user);
        String token = jwtService.generateToken(savedUser.getUsername());

        return new AuthResponse(
                savedUser.getId(),
                savedUser.getUsername(),
                savedUser.getFullName(),
                token
        );
    }

    @Transactional
    public AuthResponse register(String username, String rawPassword, String fullName) {
        RegisterRequest req = new RegisterRequest();
        req.setUsername(username);
        req.setPassword(rawPassword);
        req.setFullName(fullName);
        return register(req);
    }

    @Transactional
    public AuthResponse login(String username, String rawPassword) {
        String input = username == null ? "" : username.trim();
        User user = userRepository.findByUsername(input)
                .or(() -> userRepository.findByEmailIgnoreCase(input))
                .orElseThrow(() ->
                        new IllegalArgumentException("Tên đăng nhập hoặc mật khẩu không chính xác")
                );

        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new IllegalArgumentException(
                    "Tên đăng nhập hoặc mật khẩu không chính xác"
            );
        }

        user.setIsOnline(true);
        user.setLastSeen(LocalDateTime.now());
        userRepository.save(user);

        messagingTemplate.convertAndSend(
                "/topic/presence",
                new PresenceEvent(user.getId(), user.getUsername(), true, user.getLastSeen())
        );

        String token = jwtService.generateToken(user.getUsername());

        return new AuthResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                token
        );
    }

    @Transactional
    public void logout(String username) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setIsOnline(false);
            user.setLastSeen(LocalDateTime.now());
            userRepository.save(user);
            messagingTemplate.convertAndSend(
                    "/topic/presence",
                    new PresenceEvent(user.getId(), user.getUsername(), false, user.getLastSeen())
            );
        });
    }
}
