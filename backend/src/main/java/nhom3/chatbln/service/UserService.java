package nhom3.chatbln.service;

import nhom3.chatbln.dto.UserProfileResponse;
import nhom3.chatbln.dto.UserSearchResponse;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;

    public UserService(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String username) {

        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy người dùng")
                );

        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getAvatarUrl(),
                user.getIsOnline(),
                user.getLastSeen()
        );
    }

    @Transactional(readOnly = true)
    public List<UserSearchResponse> searchUsers(
            String currentUsername, String keyword) {

        if (keyword == null || keyword.isBlank()) {
            throw new IllegalArgumentException(
                    "Từ khóa tìm kiếm không được để trống");
        }

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản"));

        return userRepository.searchUsers(
                        keyword.trim(),
                        currentUser.getId()
                ).stream()
                .map(user -> new UserSearchResponse(
                        user.getId(),
                        user.getUsername(),
                        user.getFullName(),
                        user.getAvatarUrl(),
                        user.getIsOnline()
                ))
                .toList();
    }
}