package nhom3.chatbln.service;

import nhom3.chatbln.dto.FriendResponse;
import nhom3.chatbln.dto.FriendshipEventDto;
import nhom3.chatbln.entity.FriendRequestLog;
import nhom3.chatbln.entity.Friendship;
import nhom3.chatbln.entity.FriendshipStatus;
import nhom3.chatbln.entity.User;
import nhom3.chatbln.repository.FriendRequestLogRepository;
import nhom3.chatbln.repository.FriendshipRepository;
import nhom3.chatbln.repository.UserRepository;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Service
public class FriendshipService {

    public static final int MAX_DAILY_REQUESTS_PER_TARGET = 5;

    private final FriendshipRepository friendshipRepository;
    private final FriendRequestLogRepository friendRequestLogRepository;
    private final UserRepository userRepository;
    private final SimpMessagingTemplate messagingTemplate;

    public FriendshipService(
            FriendshipRepository friendshipRepository,
            FriendRequestLogRepository friendRequestLogRepository,
            UserRepository userRepository,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.friendshipRepository = friendshipRepository;
        this.friendRequestLogRepository = friendRequestLogRepository;
        this.userRepository = userRepository;
        this.messagingTemplate = messagingTemplate;
    }

    /**
     * Gửi lời mời kết bạn (cho phép gửi lại khi bị từ chối hoặc đã hủy kết bạn, giới hạn tối đa 5 lần/ngày/người nhận).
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

        Long requesterId = requester.getId();
        String requesterUsername = requester.getUsername();
        Long addresseeId = addressee.getId();
        String addresseeUsername = addressee.getUsername();

        // 3. Không cho phép tự kết bạn
        if (requesterId.equals(addresseeId)) {
            throw new IllegalArgumentException(
                    "Bạn không thể gửi lời mời kết bạn cho chính mình"
            );
        }

        // 4. Kiểm tra quan hệ giữa hai người theo cả hai chiều
        List<Friendship> existingRelationships =
                friendshipRepository
                        .findByRequester_IdAndAddressee_IdOrRequester_IdAndAddressee_Id(
                                requesterId,
                                addresseeId,
                                addresseeId,
                                requesterId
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

        // 6. Kiểm tra giới hạn tối đa 5 lần gửi lời mời kết bạn / ngày tới cùng một người nhận chống spam
        LocalDate today = LocalDate.now();
        LocalDateTime startOfToday = today.atStartOfDay();
        LocalDateTime startOfTomorrow = today.plusDays(1).atStartOfDay();
        long sentToday = friendRequestLogRepository
                .countByRequester_IdAndAddressee_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
                        requesterId,
                        addresseeId,
                        startOfToday,
                        startOfTomorrow
                );
        if (sentToday >= MAX_DAILY_REQUESTS_PER_TARGET) {
            throw new IllegalArgumentException(
                    "Bạn đã gửi lời mời kết bạn tới người này tối đa "
                            + MAX_DAILY_REQUESTS_PER_TARGET
                            + " lần trong hôm nay. Vui lòng thử lại vào ngày mai."
            );
        }

        // 7. Nếu có lời mời cũ đã bị từ chối (REJECTED), xóa trực tiếp bằng JPQL flush ngay lập tức
        //    để không vướng unique key uq_friendship khi INSERT bản ghi IDENTITY mới
        if (!existingRelationships.isEmpty()) {
            friendshipRepository.deleteBetweenUsers(requesterId, addresseeId);
            requester = userRepository.findById(requesterId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản người gửi"));
            addressee = userRepository.findById(addresseeId)
                    .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy người dùng cần kết bạn"));
        }

        // 8. Tạo lời mời mới & ghi nhật ký chống spam theo ngày
        Friendship friendship = new Friendship();
        friendship.setRequester(requester);
        friendship.setAddressee(addressee);
        friendship.setStatus(FriendshipStatus.PENDING);

        Friendship saved = friendshipRepository.save(friendship);
        friendRequestLogRepository.save(new FriendRequestLog(requester, addressee));

        broadcastFriendshipEvent("FRIEND_REQUESTED", requesterId, requesterUsername, addresseeId, addresseeUsername);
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

    /**
     * Thu hồi / hủy lời mời kết bạn đã gửi (khi đang ở trạng thái PENDING).
     */
    @Transactional
    public void cancelSentRequest(String currentUsername, Long friendshipId) {
        User currentUser = userRepository.findByUsername(currentUsername)
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy tài khoản hiện tại"));

        Friendship friendship = friendshipRepository
                .findByIdAndRequester_Id(friendshipId, currentUser.getId())
                .orElseThrow(() -> new IllegalArgumentException("Không tìm thấy lời mời kết bạn đã gửi"));

        if (friendship.getStatus() != FriendshipStatus.PENDING) {
            throw new IllegalArgumentException("Lời mời kết bạn này không còn ở trạng thái chờ phản hồi");
        }

        Long actorId = currentUser.getId();
        String actorUsername = currentUser.getUsername();
        Long targetId = friendship.getAddressee() != null ? friendship.getAddressee().getId() : null;
        String targetUsername = friendship.getAddressee() != null ? friendship.getAddressee().getUsername() : null;

        friendshipRepository.deleteByIdAndRequesterIdAndStatus(
                friendshipId,
                actorId,
                FriendshipStatus.PENDING
        );

        broadcastFriendshipEvent("FRIEND_CANCELLED", actorId, actorUsername, targetId, targetUsername);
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
                            friend.getEffectiveIsOnline(),
                            friend.getEffectivePresenceStatus(),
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