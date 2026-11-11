package nhom3.chatbln.dto;

public class UserSearchResponse {

    private Long id;
    private String username;
    private String fullName;
    private String avatarUrl;
    private Boolean isOnline;

    public UserSearchResponse(Long id, String username, String fullName,
                              String avatarUrl, Boolean isOnline) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.avatarUrl = avatarUrl;
        this.isOnline = isOnline;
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
}