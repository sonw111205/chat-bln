package nhom3.chatbln.service;

import nhom3.chatbln.dto.FriendResponse;
import nhom3.chatbln.dto.FriendshipEventDto;
import nhom3.chatbln.entity.Friendship;
import nhom3.chatbln.entity.FriendshipStatus;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.FriendshipRepository;
import nhom3.chatbln.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
public class FriendshipService {

    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public FriendshipService(
            FriendshipRepository friendshipRepository,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.friendshipRepository = friendshipRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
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

        Friendship saved = friendshipRepository.save(friendship);
        broadcastFriendshipEvent("FRIEND_REQUESTED", requester.getId(), requester.getUsername(), addressee.getId(), addressee.getUsername());
        return saved;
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

        Friendship saved = friendshipRepository.save(friendship);
        User requester = saved.getRequester();
        broadcastFriendshipEvent(
                "FRIEND_ACCEPTED",
                currentUser.getId(),
                currentUser.getUsername(),
                requester != null ? requester.getId() : null,
                requester != null ? requester.getUsername() : null
        );
        return saved;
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

        Friendship saved = friendshipRepository.save(friendship);
        User requester = saved.getRequester();
        broadcastFriendshipEvent(
                "FRIEND_REJECTED",
                currentUser.getId(),
                currentUser.getUsername(),
                requester != null ? requester.getId() : null,
                requester != null ? requester.getUsername() : null
        );
        return saved;
    }

    /**
     * Hủy kết bạn (xóa tư cách bạn bè, đưa về trạng thái chưa kết bạn và cho phép kết bạn lại).
     */
    @Transactional
    public void unfriend(String currentUsername, Long targetUserId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng"));

        Long actorId = currentUser.getId();
        String actorUsername = currentUser.getUsername();
        Long otherId = targetUser.getId();
        String otherUsername = targetUser.getUsername();

        if (actorId.equals(otherId)) {
            throw new IllegalArgumentException("Thao tác không hợp lệ");
        }

        int deleted = friendshipRepository.deleteBetweenUsers(actorId, otherId);
        if (deleted == 0) {
            throw new IllegalArgumentException("Hai người hiện không ở trong danh sách bạn bè");
        }

        broadcastFriendshipEvent("UNFRIENDED", actorId, actorUsername, otherId, otherUsername);
    }

    private void broadcastFriendshipEvent(
            String type,
            Long actorId,
            String actorUsername,
            Long targetId,
            String targetUsername
    ) {
        FriendshipEventDto event = new FriendshipEventDto(type, actorId, targetId);
        if (actorUsername != null && !actorUsername.isBlank()) {
            messagingTemplate.convertAndSend("/topic/friendships/" + actorUsername, event);
        }
        if (targetUsername != null && !targetUsername.isBlank()) {
            messagingTemplate.convertAndSend("/topic/friendships/" + targetUsername, event);
        }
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