package nhom3.chatbln.service;

import nhom3.chatbln.dto.FriendResponse;
import nhom3.chatbln.entity.Friendship;
import nhom3.chatbln.entity.FriendshipStatus;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.FriendshipRepository;
import nhom3.chatbln.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FriendshipService {

    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;

    public FriendshipService(
            FriendshipRepository friendshipRepository,
            UserRepository userRepository
    ) {
        this.friendshipRepository = friendshipRepository;
        this.userRepository = userRepository;
    }

    /**
     * Gửi lời mời kết bạn.
     */
    @Transactional
    public Friendship sendRequest(String currentUsername, Long targetUserId) {

        // 1. Tìm người gửi lời mời
        User requester = userRepository.findByUsername(currentUsername)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy tài khoản người gửi")
                );

        // 2. Tìm người nhận lời mời
        User addressee = userRepository.findById(targetUserId)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy người dùng cần kết bạn")
                );

        // 3. Không cho phép tự kết bạn
        if (requester.getId().equals(addressee.getId())) {
            throw new IllegalArgumentException(
                    "Bạn không thể gửi lời mời kết bạn cho chính mình"
            );
        }

        // 4. Kiểm tra quan hệ giữa hai người theo cả hai chiều
        List<Friendship> existingRelationships =
                friendshipRepository
                        .findByRequester_IdAndAddressee_IdOrRequester_IdAndAddressee_Id(
                                requester.getId(),
                                addressee.getId(),
                                addressee.getId(),
                                requester.getId()
                        );

        // 5. Kiểm tra trạng thái quan hệ hiện tại
        for (Friendship relationship : existingRelationships) {

            if (relationship.getStatus() == FriendshipStatus.ACCEPTED) {
                throw new IllegalArgumentException(
                        "Hai người đã là bạn bè"
                );
            }

            if (relationship.getStatus() == FriendshipStatus.PENDING) {
                throw new IllegalArgumentException(
                        "Lời mời kết bạn giữa hai người đang chờ xử lý"
                );
            }
        }

        // 6. Nếu lời mời cũ đã bị từ chối, xóa để cho phép gửi lại
        if (!existingRelationships.isEmpty()) {
            friendshipRepository.deleteAll(existingRelationships);
        }

        // 7. Tạo lời mời mới
        Friendship friendship = new Friendship();

        friendship.setRequester(requester);
        friendship.setAddressee(addressee);
        friendship.setStatus(FriendshipStatus.PENDING);

        return friendshipRepository.save(friendship);
    }

    /**
     * Chấp nhận lời mời kết bạn.
     */
    @Transactional
    public Friendship acceptRequest(String currentUsername, Long friendshipId) {

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy tài khoản")
                );

        Friendship friendship = friendshipRepository
                .findByIdAndAddressee_Id(friendshipId, currentUser.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy lời mời kết bạn")
                );

        if (friendship.getStatus() != FriendshipStatus.PENDING) {
            throw new IllegalArgumentException(
                    "Lời mời này không còn ở trạng thái chờ xử lý"
            );
        }

        friendship.setStatus(FriendshipStatus.ACCEPTED);

        return friendshipRepository.save(friendship);
    }

    /**
     * Từ chối lời mời kết bạn.
     */
    @Transactional
    public Friendship rejectRequest(String currentUsername, Long friendshipId) {

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy tài khoản")
                );

        Friendship friendship = friendshipRepository
                .findByIdAndAddressee_Id(friendshipId, currentUser.getId())
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy lời mời kết bạn")
                );

        if (friendship.getStatus() != FriendshipStatus.PENDING) {
            throw new IllegalArgumentException(
                    "Lời mời này không còn ở trạng thái chờ xử lý"
            );
        }

        friendship.setStatus(FriendshipStatus.REJECTED);

        return friendshipRepository.save(friendship);
    }

    /**
     * Lấy danh sách lời mời kết bạn đang chờ được chấp nhận.
     */
    @Transactional(readOnly = true)
    public List<Friendship> getReceivedRequests(String currentUsername) {

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() ->
                        new IllegalArgumentException("Không tìm thấy tài khoản")
                );

        return friendshipRepository.findByAddressee_IdAndStatus(
                currentUser.getId(),
                FriendshipStatus.PENDING
        );
    }

    /**
     * Lấy danh sách quan hệ bạn bè đã được chấp nhận.
     */
    @Transactional(readOnly = true)
    public List<FriendResponse> getFriends(String currentUsername) {

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản"));

        List<Friendship> friendships =
                friendshipRepository
                        .findByRequester_IdAndStatusOrAddressee_IdAndStatus(
                                currentUser.getId(), FriendshipStatus.ACCEPTED,
                                currentUser.getId(), FriendshipStatus.ACCEPTED
                        );

        return friendships.stream()
                .map(friendship -> {
                    User friend;

                    if (friendship.getRequester().getId()
                            .equals(currentUser.getId())) {
                        friend = friendship.getAddressee();
                    } else {
                        friend = friendship.getRequester();
                    }

                    return new FriendResponse(
                            friend.getId(),
                            friend.getUsername(),
                            friend.getFullName(),
                            friend.getAvatarUrl(),
                            friend.getIsOnline(),
                            friend.getLastSeen()
                    );
                })
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Friendship> getSentRequests(String currentUsername) {

        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException(
                        "Không tìm thấy tài khoản"));

        return friendshipRepository.findByRequester_IdAndStatus(
                currentUser.getId(),
                FriendshipStatus.PENDING
        );
    }
}