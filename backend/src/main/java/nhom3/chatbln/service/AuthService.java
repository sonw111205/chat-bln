package nhom3.chatbln.service;

import nhom3.chatbln.dto.AuthResponse;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.UserRepository;
import nhom3.chatbln.security.JwtService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
    }

    @Transactional
    public AuthResponse register(String username, String rawPassword, String fullName) {

        if (username == null || username.isBlank()) {
            throw new IllegalArgumentException("Tên đăng nhập không được để trống");
        }

        if (userRepository.existsByUsername(username.trim())) {
            throw new IllegalArgumentException("Tên đăng nhập đã tồn tại");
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

    public AuthResponse login(String username, String rawPassword) {

        User user = userRepository.findByUsername(username.trim())
                .orElseThrow(() ->
                        new IllegalArgumentException("Tên đăng nhập hoặc mật khẩu không chính xác")
                );

        if (!passwordEncoder.matches(rawPassword, user.getPassword())) {
            throw new IllegalArgumentException(
                    "Tên đăng nhập hoặc mật khẩu không chính xác"
            );
        }

        String token = jwtService.generateToken(user.getUsername());

        return new AuthResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                token
        );
    }
}