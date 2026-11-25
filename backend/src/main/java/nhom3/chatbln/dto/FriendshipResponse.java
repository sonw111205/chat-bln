package nhom3.chatbln.dto;

import nhom3.chatbln.entity.FriendshipStatus;
import java.time.LocalDateTime;

public class FriendshipResponse {

    private Long id;
    private Long requesterId;
    private String requesterUsername;
    private String requesterFullName;
    private String requesterAvatarUrl;
    private Long addresseeId;
    private FriendshipStatus status;
    private LocalDateTime createdAt;

    public FriendshipResponse(
            Long id,
            Long requesterId,
            Long addresseeId,
            FriendshipStatus status,
            LocalDateTime createdAt
    ) {
        this(id, requesterId, null, null, null, addresseeId, status, createdAt);
    }

    public FriendshipResponse(
            Long id,
            Long requesterId,
            String requesterUsername,
            String requesterFullName,
            String requesterAvatarUrl,
            Long addresseeId,
            FriendshipStatus status,
            LocalDateTime createdAt
    ) {
        this.id = id;
        this.requesterId = requesterId;
        this.requesterUsername = requesterUsername;
        this.requesterFullName = requesterFullName;
        this.requesterAvatarUrl = requesterAvatarUrl;
        this.addresseeId = addresseeId;
        this.status = status;
        this.createdAt = createdAt;
    }

    public Long getId() {
        return id;
    }

    public Long getRequesterId() {
        return requesterId;
    }

    public String getRequesterUsername() {
        return requesterUsername;
    }

    public String getRequesterFullName() {
        return requesterFullName;
    }

    public String getRequesterAvatarUrl() {
        return requesterAvatarUrl;
    }

    public Long getAddresseeId() {
        return addresseeId;
    }

    public FriendshipStatus getStatus() {
        return status;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }
}
