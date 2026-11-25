package nhom3.chatbln.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public class UserProfileResponse {

    private Long id;
    private String username;
    private String fullName;
    private String email;
    private String phone;
    private String gender;
    private LocalDate dob;
    private String bio;
    private String avatarUrl;
    private Boolean isOnline;
    private String presenceStatus;
    private LocalDateTime lastSeen;

    public UserProfileResponse(
            Long id,
            String username,
            String fullName,
            String avatarUrl,
            Boolean isOnline,
            LocalDateTime lastSeen
    ) {
        this(id, username, fullName, null, null, null, null, null, avatarUrl, isOnline, "ONLINE", lastSeen);
    }

    public UserProfileResponse(
            Long id,
            String username,
            String fullName,
            String email,
            String phone,
            String gender,
            LocalDate dob,
            String bio,
            String avatarUrl,
            Boolean isOnline,
            LocalDateTime lastSeen
    ) {
        this(id, username, fullName, email, phone, gender, dob, bio, avatarUrl, isOnline, "ONLINE", lastSeen);
    }

    public UserProfileResponse(
            Long id,
            String username,
            String fullName,
            String email,
            String phone,
            String gender,
            LocalDate dob,
            String bio,
            String avatarUrl,
            Boolean isOnline,
            String presenceStatus,
            LocalDateTime lastSeen
    ) {
        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.email = email;
        this.phone = phone;
        this.gender = gender;
        this.dob = dob;
        this.bio = bio;
        this.avatarUrl = avatarUrl;
        this.isOnline = isOnline;
        this.presenceStatus = presenceStatus;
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

    public String getAvatarUrl() {
        return avatarUrl;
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
