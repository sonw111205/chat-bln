package nhom3.chatbln.service;

import nhom3.chatbln.dto.UpdateProfileRequest;
import nhom3.chatbln.dto.UserProfileResponse;
import nhom3.chatbln.dto.UserSearchResponse;
import nhom3.chatbln.entity.Friendship;
import nhom3.chatbln.entity.FriendshipStatus;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.FriendshipRepository;
import nhom3.chatbln.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final FriendshipRepository friendshipRepository;

    public UserService(UserRepository userRepository, FriendshipRepository friendshipRepository) {
        this.userRepository = userRepository;
        this.friendshipRepository = friendshipRepository;
    }

    @Transactional(readOnly = true)
    public UserProfileResponse getProfile(String username) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy người dùng")
                );

        return toProfileResponse(user);
    }

    @Transactional
    public UserProfileResponse updateProfile(String username, UpdateProfileRequest request) {
        User user = userRepository.findByUsername(username)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy người dùng")
                );

        if (request.getFullName() != null && !request.getFullName().isBlank()) {
            user.setFullName(request.getFullName().trim());
        }
        if (request.getEmail() != null) {
            String trimmedEmail = request.getEmail().trim();
            if (trimmedEmail.isEmpty()) {
                user.setEmail(null);
            } else {
                if (userRepository.existsByEmailIgnoreCaseAndIdNot(trimmedEmail, user.getId())) {
                    throw new IllegalArgumentException("Địa chỉ email này đã được sử dụng bởi tài khoản khác");
                }
                user.setEmail(trimmedEmail);
            }
        }
        if (request.getPhone() != null) {
            user.setPhone(request.getPhone().isBlank() ? null : request.getPhone().trim());
        }
        if (request.getGender() != null && !request.getGender().isBlank()) {
            user.setGender(request.getGender().trim());
        }
        if (request.getDob() != null) {
            user.setDob(request.getDob());
        }
        if (request.getBio() != null) {
            user.setBio(request.getBio().isBlank() ? null : request.getBio().trim());
        }
        if (request.getAvatarUrl() != null) {
            user.setAvatarUrl(request.getAvatarUrl().isBlank() ? null : request.getAvatarUrl().trim());
        }

        User saved = userRepository.save(user);
        return toProfileResponse(saved);
    }

    @Transactional(readOnly = true)
    public List<UserSearchResponse> searchUsers(
            String currentUsername, String keyword) {

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản"));

        String normalized = keyword == null ? "" : keyword.trim().replaceFirst("^@+", "");
        if (normalized.isEmpty()) {
            return List.of();
        }

        return userRepository.searchUsers(
                        normalized,
                        currentUser.getId()
                ).stream()
                .map(user -> {
                    List<Friendship> relations = friendshipRepository
                            .findByRequester_IdAndAddressee_IdOrRequester_IdAndAddressee_Id(
                                    currentUser.getId(), user.getId(),
                                    user.getId(), currentUser.getId()
                            );
                    boolean isFriend = relations.stream()
                            .anyMatch(f -> f.getStatus() == FriendshipStatus.ACCEPTED);
                    boolean isPending = !isFriend && relations.stream()
                            .anyMatch(f -> f.getStatus() == FriendshipStatus.PENDING);
                    String status = isFriend ? "ACCEPTED" : (isPending ? "PENDING" : null);

                    return new UserSearchResponse(
                            user.getId(),
                            user.getUsername(),
                            user.getFullName(),
                            user.getAvatarUrl(),
                            user.getIsOnline(),
                            isFriend,
                            status
                    );
                })
                .toList();
    }

    private UserProfileResponse toProfileResponse(User user) {
        return new UserProfileResponse(
                user.getId(),
                user.getUsername(),
                user.getFullName(),
                user.getEmail(),
                user.getPhone(),
                user.getGender(),
                user.getDob(),
                user.getBio(),
                user.getAvatarUrl(),
                user.getIsOnline(),
                user.getLastSeen()
        );
    }
}
