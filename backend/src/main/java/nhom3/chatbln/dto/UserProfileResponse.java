package nhom3.chatbln.dto;

import java.time.LocalDateTime;

public class UserProfileResponse {

    private Long id;
    private String username;
    private String fullName;
    private String avatarUrl;
    private Boolean isOnline;
    private LocalDateTime lastSeen;

    public UserProfileResponse(
            Long id,
            String username,
            String fullName,
            String avatarUrl,
            Boolean isOnline,
            LocalDateTime lastSeen
    ) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
        this.isOnline = isOnline;
        this.lastSeen = lastSeen;
    }

    public Long getId() {
        return id;
    }

    public String getUsername() {
        return username;
    }

    public String getFullName() {
        return fullName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public Boolean getIsOnline() {
        return isOnline;
    }

    public LocalDateTime getLastSeen() {
        return lastSeen;
    }
}