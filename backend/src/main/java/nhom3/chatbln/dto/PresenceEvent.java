package nhom3.chatbln.dto;

import java.time.LocalDateTime;

public class PresenceEvent {

    private Long userId;
    private String username;
    private Boolean isOnline;
    private String presenceStatus;
    private LocalDateTime lastSeen;

    public PresenceEvent() {
    }

    public PresenceEvent(Long userId, String username, Boolean isOnline, LocalDateTime lastSeen) {
        this(userId, username, isOnline, Boolean.TRUE.equals(isOnline) ? "ONLINE" : "OFFLINE", lastSeen);
    }

    public PresenceEvent(
            Long userId,
            String username,
            Boolean isOnline,
            String presenceStatus,
            LocalDateTime lastSeen
    ) {
        this.userId = userId;
        this.username = username;
        this.isOnline = isOnline;
        this.presenceStatus = presenceStatus;
        this.lastSeen = lastSeen;
    }

    public Long getUserId() {
        return userId;
    }

    public String getUsername() {
        return username;
    }

    public Boolean getIsOnline() {
        return isOnline;
    }

    public String getPresenceStatus() {
        return presenceStatus;
    }

    public LocalDateTime getLastSeen() {
        return lastSeen;
    }
}
