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

import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

@Service
public class AuthService {

    private static final long OTP_TTL_MILLIS = 5 * 60 * 1000L;
    private static final int MAX_OTP_ATTEMPTS = 5;

    private static final class PendingResetOtp {
        final String otp;
        final long expiresAtMillis;
        int attempts;

        PendingResetOtp(String otp, long expiresAtMillis) {
            this.otp = otp;
            this.expiresAtMillis = expiresAtMillis;
            this.attempts = 0;
        }
    }

    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final SimpMessagingTemplate messagingTemplate;
    private final SecureRandom secureRandom = new SecureRandom();
    private final Map<String, PendingResetOtp> pendingResetOtps = new ConcurrentHashMap<>();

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
        user.setIsOnline(true);
        user.setPresenceStatus("ONLINE");
        user.setLastSeen(LocalDateTime.now());

        User savedUser = userRepository.save(user);
        messagingTemplate.convertAndSend(
                "/topic/presence",
                new PresenceEvent(
                        savedUser.getId(),
                        savedUser.getUsername(),
                        savedUser.getEffectiveIsOnline(),
                        savedUser.getEffectivePresenceStatus(),
                        savedUser.getLastSeen()
                )
        );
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
                .or(() -> userRepository.findFirstByEmailIgnoreCaseOrderByIdAsc(input))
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
        User saved = userRepository.save(user);

        messagingTemplate.convertAndSend(
                "/topic/presence",
                new PresenceEvent(
                        saved.getId(),
                        saved.getUsername(),
                        saved.getEffectiveIsOnline(),
                        saved.getEffectivePresenceStatus(),
                        saved.getLastSeen()
                )
        );

        String token = jwtService.generateToken(saved.getUsername());

        return new AuthResponse(
                saved.getId(),
                saved.getUsername(),
                saved.getFullName(),
                token
        );
    }

    @Transactional
    public void logout(String username) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setIsOnline(false);
            user.setLastSeen(LocalDateTime.now());
            User saved = userRepository.save(user);
            messagingTemplate.convertAndSend(
                    "/topic/presence",
                    new PresenceEvent(
                            saved.getId(),
                            saved.getUsername(),
                            false,
                            "OFFLINE",
                            saved.getLastSeen()
                    )
            );
        });
    }

    @Transactional(readOnly = true)
    public Map<String, String> requestPasswordResetOtp(String rawEmail) {
        String normalizedEmail = rawEmail == null ? "" : rawEmail.trim().toLowerCase(Locale.ROOT);
        if (normalizedEmail.isEmpty()) {
            throw new IllegalArgumentException("Vui lòng nhập địa chỉ email đã đăng ký");
        }

        User user = userRepository.findFirstByEmailIgnoreCaseOrderByIdAsc(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản nào gắn với địa chỉ email này!"
                ));

        String otp = String.format(Locale.ROOT, "%06d", 100000 + secureRandom.nextInt(900000));
        pendingResetOtps.put(normalizedEmail, new PendingResetOtp(otp, System.currentTimeMillis() + OTP_TTL_MILLIS));

        return Map.of(
                "email", user.getEmail(),
                "username", user.getUsername(),
                "fullName", user.getFullName() != null ? user.getFullName() : user.getUsername(),
                "otp", otp
        );
    }

    public void verifyPasswordResetOtp(String rawEmail, String rawOtp) {
        String normalizedEmail = rawEmail == null ? "" : rawEmail.trim().toLowerCase(Locale.ROOT);
        String otp = rawOtp == null ? "" : rawOtp.trim();

        PendingResetOtp record = pendingResetOtps.get(normalizedEmail);
        if (record == null) {
            throw new IllegalArgumentException("Mã xác nhận đã hết hạn hoặc chưa được tạo. Vui lòng gửi lại mã mới!");
        }
        if (System.currentTimeMillis() > record.expiresAtMillis) {
            pendingResetOtps.remove(normalizedEmail);
            throw new IllegalArgumentException("Mã OTP đã hết hiệu lực (quá 5 phút). Vui lòng gửi lại mã mới!");
        }
        if (!record.otp.equals(otp)) {
            record.attempts++;
            if (record.attempts >= MAX_OTP_ATTEMPTS) {
                pendingResetOtps.remove(normalizedEmail);
                throw new IllegalArgumentException("Bạn đã nhập sai OTP quá 5 lần. Vui lòng yêu cầu mã mới!");
            }
            throw new IllegalArgumentException("Mã OTP không chính xác! Vui lòng kiểm tra lại.");
        }
    }

    @Transactional
    public void resetPasswordWithOtp(String rawEmail, String rawOtp, String newPassword) {
        if (newPassword == null || newPassword.length() < 6 || newPassword.length() > 72) {
            throw new IllegalArgumentException("Mật khẩu mới phải từ 6 đến 72 ký tự");
        }

        verifyPasswordResetOtp(rawEmail, rawOtp);

        String normalizedEmail = rawEmail.trim().toLowerCase(Locale.ROOT);
        User user = userRepository.findFirstByEmailIgnoreCaseOrderByIdAsc(normalizedEmail)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản nào gắn với địa chỉ email này!"
                ));

        user.setPassword(passwordEncoder.encode(newPassword));
        userRepository.save(user);
        pendingResetOtps.remove(normalizedEmail);
    }
}
