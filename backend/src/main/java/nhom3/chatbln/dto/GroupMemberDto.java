package nhom3.chatbln.dto;

import java.time.LocalDateTime;

public class GroupMemberDto {
    private Long id;
    private String username;
    private String fullName;
    private String avatarUrl;
    private String role;
    private Boolean isOnline;
    private String presenceStatus;
    private LocalDateTime lastSeen;
    private LocalDateTime joinedAt;

    public GroupMemberDto() {
    }

    public GroupMemberDto(Long id, String username, String fullName, String avatarUrl,
                          String role, Boolean isOnline, LocalDateTime lastSeen, LocalDateTime joinedAt) {
        this(id, username, fullName, avatarUrl, role, isOnline, Boolean.TRUE.equals(isOnline) ? "ONLINE" : "OFFLINE", lastSeen, joinedAt);
    }

    public GroupMemberDto(Long id, String username, String fullName, String avatarUrl,
                          String role, Boolean isOnline, String presenceStatus,
                          LocalDateTime lastSeen, LocalDateTime joinedAt) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
        this.role = role;
        this.isOnline = isOnline;
        this.presenceStatus = presenceStatus;
        this.lastSeen = lastSeen;
        this.joinedAt = joinedAt;
    }

    public Long getId() {
        return id;
    }

    public void setId(Long id) {
        this.id = id;
    }

    public String getUsername() {
        return username;
    }

    public void setUsername(String username) {
        this.username = username;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public Boolean getIsOnline() {
        return isOnline;
    }

    public void setIsOnline(Boolean isOnline) {
        this.isOnline = isOnline;
    }

    public String getPresenceStatus() {
        return presenceStatus;
    }

    public void setPresenceStatus(String presenceStatus) {
        this.presenceStatus = presenceStatus;
    }

    public LocalDateTime getLastSeen() {
        return lastSeen;
    }

    public void setLastSeen(LocalDateTime lastSeen) {
        this.lastSeen = lastSeen;
    }

    public LocalDateTime getJoinedAt() {
        return joinedAt;
    }

    public void setJoinedAt(LocalDateTime joinedAt) {
        this.joinedAt = joinedAt;
    }
}
