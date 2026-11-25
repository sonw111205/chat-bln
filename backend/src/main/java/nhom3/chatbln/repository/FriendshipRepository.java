package nhom3.chatbln.repository;

import nhom3.chatbln.entity.Friendship;
import nhom3.chatbln.entity.FriendshipStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;

public interface FriendshipRepository extends JpaRepository<Friendship, Long> {

    // Kiểm tra lời mời giữa hai người theo đúng chiều
    boolean existsByRequester_IdAndAddressee_Id(
            Long requesterId,
            Long addresseeId
    );

    // Tìm quan hệ giữa hai người theo cả hai chiều
    List<Friendship> findByRequester_IdAndAddressee_IdOrRequester_IdAndAddressee_Id(
            Long requesterId,
            Long addresseeId,
            Long reverseRequesterId,
            Long reverseAddresseeId
    );

    // Lời mời kết bạn nhận được đang chờ
    List<Friendship> findByAddressee_IdAndStatus(
            Long addresseeId,
            FriendshipStatus status
    );

    // Lời mời kết bạn đã gửi
    List<Friendship> findByRequester_IdAndStatus(
            Long requesterId,
            FriendshipStatus status
    );

    // Danh sách quan hệ bạn bè đã chấp nhận
    List<Friendship> findByRequester_IdAndStatusOrAddressee_IdAndStatus(
            Long requesterId,
            FriendshipStatus requesterStatus,
            Long addresseeId,
            FriendshipStatus addresseeStatus
    );

    // Tìm lời mời theo ID và người nhận
    Optional<Friendship> findByIdAndAddressee_Id(
            Long id,
            Long addresseeId
    );

    Optional<Friendship> findByIdAndRequester_Id(
            Long id,
            Long requesterId
    );

    boolean existsByRequester_IdAndAddressee_IdAndStatus(
            Long requesterId,
            Long addresseeId,
            FriendshipStatus status
    );

    default boolean areFriends(Long userId1, Long userId2) {
        if (userId1 == null || userId2 == null) return false;
        return existsByRequester_IdAndAddressee_IdAndStatus(userId1, userId2, FriendshipStatus.ACCEPTED)
                || existsByRequester_IdAndAddressee_IdAndStatus(userId2, userId1, FriendshipStatus.ACCEPTED);
    }

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        DELETE FROM Friendship f
        WHERE (f.requester.id = :u1 AND f.addressee.id = :u2)
           OR (f.requester.id = :u2 AND f.addressee.id = :u1)
    """)
    int deleteBetweenUsers(@Param("u1") Long userId1, @Param("u2") Long userId2);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("""
        DELETE FROM Friendship f
        WHERE f.id = :id AND f.requester.id = :requesterId AND f.status = :status
    """)
    int deleteByIdAndRequesterIdAndStatus(
            @Param("id") Long id,
            @Param("requesterId") Long requesterId,
            @Param("status") FriendshipStatus status
    );
}