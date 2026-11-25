package nhom3.chatbln.repository;

import nhom3.chatbln.entity.FriendRequestLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.LocalDateTime;

public interface FriendRequestLogRepository extends JpaRepository<FriendRequestLog, Long> {

    long countByRequester_IdAndAddressee_IdAndCreatedAtGreaterThanEqualAndCreatedAtLessThan(
            Long requesterId,
            Long addresseeId,
            LocalDateTime startInclusive,
            LocalDateTime endExclusive
    );
}
