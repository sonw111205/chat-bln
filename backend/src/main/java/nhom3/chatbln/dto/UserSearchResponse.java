package nhom3.chatbln.dto;

public class UserSearchResponse {

    private Long id;
    private String username;
    private String fullName;
    private String avatarUrl;
    private Boolean isOnline;
    private String presenceStatus;
    private Boolean isFriend;
    private String friendshipStatus;

    public UserSearchResponse(Long id, String username, String fullName,
                              String avatarUrl, Boolean isOnline) {
        this(id, username, fullName, avatarUrl, isOnline, Boolean.TRUE.equals(isOnline) ? "ONLINE" : "OFFLINE", false, null);
    }

    public UserSearchResponse(Long id, String username, String fullName,
                              String avatarUrl, Boolean isOnline,
                              Boolean isFriend, String friendshipStatus) {
        this(id, username, fullName, avatarUrl, isOnline, Boolean.TRUE.equals(isOnline) ? "ONLINE" : "OFFLINE", isFriend, friendshipStatus);
    }

    public UserSearchResponse(Long id, String username, String fullName,
                              String avatarUrl, Boolean isOnline,
                              String presenceStatus, Boolean isFriend, String friendshipStatus) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
        this.isOnline = isOnline;
        this.presenceStatus = presenceStatus;
        this.isFriend = isFriend;
        this.friendshipStatus = friendshipStatus;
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

    public String getPresenceStatus() {
        return presenceStatus;
    }

    public Boolean getIsFriend() {
        return isFriend;
    }

    public String getFriendshipStatus() {
        return friendshipStatus;
    }
}