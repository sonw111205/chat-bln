package nhom3.chatbln.dto;

import nhom3.chatbln.entity.FriendshipStatus;

import java.time.LocalDateTime;

public class FriendshipResponse {

    private Long id;
    private Long requesterId;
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
        this.id = id;
        this.requesterId = requesterId;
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