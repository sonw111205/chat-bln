package nhom3.chatbln.repository;

import nhom3.chatbln.entity.Friendship;
import nhom3.chatbln.entity.FriendshipStatus;
import org.springframework.data.jpa.repository.JpaRepository;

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

    boolean existsByRequester_IdAndAddressee_IdAndStatus(
            Long requesterId,
            Long addresseeId,
            FriendshipStatus status
    );
}