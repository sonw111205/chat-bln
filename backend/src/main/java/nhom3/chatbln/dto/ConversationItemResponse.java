package nhom3.chatbln.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public class ConversationItemResponse {
    private Long id;
    private String name;
    private String type;
    private String groupVisibility;
    private String inviteCode;
    private Integer pendingJoinRequestCount;
    private String avatarUrl;
    private Boolean isOnline;
    private String presenceStatus;
    private Long targetUserId;
    private String targetUsername;
    private String email;
    private String phone;
    private String gender;
    private LocalDate dob;
    private String bio;
    private LocalDateTime lastSeen;
    private String lastMessage;
    private String lastMessageSenderName;
    private String lastMessageSenderUsername;
    private LocalDateTime lastMessageTime;
    private String currentUserRole;
    private Integer memberCount;
    private List<GroupMemberDto> members;
    private Boolean isFriend;
    private String friendshipStatus;

    public ConversationItemResponse() {
    }

    public ConversationItemResponse(Long id, String name, String type, String avatarUrl,
                                    Boolean isOnline, Long targetUserId,
                                    String lastMessage, LocalDateTime lastMessageTime) {
        this(id, name, type, avatarUrl, isOnline, targetUserId,
                null, null, null, null, null, null, null,
                lastMessage, null, null, lastMessageTime);
    }

    public ConversationItemResponse(Long id, String name, String type, String avatarUrl,
                                    Boolean isOnline, Long targetUserId,
                                    String targetUsername, String email, String phone,
                                    String gender, LocalDate dob, String bio, LocalDateTime lastSeen,
                                    String lastMessage, LocalDateTime lastMessageTime) {
        this(id, name, type, avatarUrl, isOnline, targetUserId,
                targetUsername, email, phone, gender, dob, bio, lastSeen,
                lastMessage, null, null, lastMessageTime);
    }

    public ConversationItemResponse(Long id, String name, String type, String avatarUrl,
                                    Boolean isOnline, Long targetUserId,
                                    String targetUsername, String email, String phone,
                                    String gender, LocalDate dob, String bio, LocalDateTime lastSeen,
                                    String lastMessage, String lastMessageSenderName, String lastMessageSenderUsername,
                                    LocalDateTime lastMessageTime) {
        this.id = id;
        this.name = name;
        this.type = type;
        this.avatarUrl = avatarUrl;
        this.isOnline = isOnline;
        this.targetUserId = targetUserId;
        this.targetUsername = targetUsername;
        this.email = email;
        this.phone = phone;
        this.gender = gender;
        this.dob = dob;
        this.bio = bio;
        this.lastSeen = lastSeen;
        this.lastMessage = lastMessage;
        this.lastMessageSenderName = lastMessageSenderName;
        this.lastMessageSenderUsername = lastMessageSenderUsername;
        this.lastMessageTime = lastMessageTime;
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public String getType() {
        return type;
    }

    public String getGroupVisibility() {
        return groupVisibility;
    }

    public void setGroupVisibility(String groupVisibility) {
        this.groupVisibility = groupVisibility;
    }

    public String getInviteCode() {
        return inviteCode;
    }

    public void setInviteCode(String inviteCode) {
        this.inviteCode = inviteCode;
    }

    public Integer getPendingJoinRequestCount() {
        return pendingJoinRequestCount;
    }

    public void setPendingJoinRequestCount(Integer pendingJoinRequestCount) {
        this.pendingJoinRequestCount = pendingJoinRequestCount;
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

    public void setPresenceStatus(String presenceStatus) {
        this.presenceStatus = presenceStatus;
    }

    public Long getTargetUserId() {
        return targetUserId;
    }

    public String getTargetUsername() {
        return targetUsername;
    }

    public String getEmail() {
        return email;
    }

    public String getPhone() {
        return phone;
    }

    public String getGender() {
        return gender;
    }

    public LocalDate getDob() {
        return dob;
    }

    public String getBio() {
        return bio;
    }

    public LocalDateTime getLastSeen() {
        return lastSeen;
    }

    public String getLastMessage() {
        return lastMessage;
    }

    public String getLastMessageSenderName() {
        return lastMessageSenderName;
    }

    public String getLastMessageSenderUsername() {
        return lastMessageSenderUsername;
    }

    public LocalDateTime getLastMessageTime() {
        return lastMessageTime;
    }

    public String getCurrentUserRole() {
        return currentUserRole;
    }

    public void setCurrentUserRole(String currentUserRole) {
        this.currentUserRole = currentUserRole;
    }

    public Integer getMemberCount() {
        return memberCount;
    }

    public void setMemberCount(Integer memberCount) {
        this.memberCount = memberCount;
    }

    public List<GroupMemberDto> getMembers() {
        return members;
    }

    public void setMembers(List<GroupMemberDto> members) {
        this.members = members;
    }

    public Boolean getIsFriend() {
        return isFriend;
    }

    public void setIsFriend(Boolean isFriend) {
        this.isFriend = isFriend;
    }

    public String getFriendshipStatus() {
        return friendshipStatus;
    }

    public void setFriendshipStatus(String friendshipStatus) {
        this.friendshipStatus = friendshipStatus;
    }
}
