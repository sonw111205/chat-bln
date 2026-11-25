package nhom3.chatbln.dto;

public class UserSearchResponse {

    private Long id;
    private String username;
    private String fullName;
    private String avatarUrl;
    private Boolean isOnline;
    private Boolean isFriend;
    private String friendshipStatus;

    public UserSearchResponse(Long id, String username, String fullName,
                              String avatarUrl, Boolean isOnline) {
        this(id, username, fullName, avatarUrl, isOnline, false, null);
    }

    public UserSearchResponse(Long id, String username, String fullName,
                              String avatarUrl, Boolean isOnline,
                              Boolean isFriend, String friendshipStatus) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
        this.isOnline = isOnline;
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

    public Boolean getIsFriend() {
        return isFriend;
    }

    public String getFriendshipStatus() {
        return friendshipStatus;
    }
}