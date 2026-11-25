
package nhom3.chatbln.entity;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Locale;

@Entity
@Table(name = "users")
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "username", nullable = false, unique = true, length = 50)
    private String username;

    @Column(name = "password", nullable = false, length = 255)
    private String password;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "email", length = 120)
    private String email;

    @Column(name = "phone", length = 20)
    private String phone;

    @Column(name = "gender", length = 20)
    private String gender = "Khác";

    @Column(name = "dob")
    private LocalDate dob;

    @Column(name = "bio", length = 300)
    private String bio;

    @Column(name = "avatar_url", columnDefinition = "MEDIUMTEXT")
    private String avatarUrl;

    @Column(name = "is_online", nullable = false)
    private Boolean isOnline = false;

    @Column(name = "presence_status", nullable = false, length = 20)
    private String presenceStatus = "ONLINE";

    @Column(name = "last_seen")
    private LocalDateTime lastSeen;

    @Column(name = "created_at", insertable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", insertable = false, updatable = false)
    private LocalDateTime updatedAt;

    // Constructor mặc định bắt buộc cho JPA
    public User() {
    }

    // Getters và Setters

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

    public String getPassword() {
        return password;
    }

    public void setPassword(String password) {
        this.password = password;
    }

    public String getFullName() {
        return fullName;
    }

    public void setFullName(String fullName) {
        this.fullName = fullName;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getGender() {
        return gender;
    }

    public void setGender(String gender) {
        this.gender = gender;
    }

    public LocalDate getDob() {
        return dob;
    }

    public void setDob(LocalDate dob) {
        this.dob = dob;
    }

    public String getBio() {
        return bio;
    }

    public void setBio(String bio) {
        this.bio = bio;
    }

    public String getAvatarUrl() {
        return avatarUrl;
    }

    public void setAvatarUrl(String avatarUrl) {
        this.avatarUrl = avatarUrl;
    }

    public Boolean getIsOnline() {
        return isOnline;
    }

    public void setIsOnline(Boolean isOnline) {
        this.isOnline = isOnline;
    }

    public String getPresenceStatus() {
        return normalizePresenceStatus(presenceStatus);
    }

    public void setPresenceStatus(String presenceStatus) {
        this.presenceStatus = normalizePresenceStatus(presenceStatus);
    }

    public boolean getEffectiveIsOnline() {
        return Boolean.TRUE.equals(isOnline) && !"OFFLINE".equals(getPresenceStatus());
    }

    public String getEffectivePresenceStatus() {
        if (!Boolean.TRUE.equals(isOnline)) {
            return "OFFLINE";
        }
        return getPresenceStatus();
    }

    public static String normalizePresenceStatus(String raw) {
        if (raw == null || raw.isBlank()) {
            return "ONLINE";
        }
        return switch (raw.trim().toUpperCase(Locale.ROOT)) {
            case "IDLE", "AWAY" -> "IDLE";
            case "SLEEP" -> "SLEEP";
            case "DND", "BUSY" -> "DND";
            case "OFFLINE", "INVISIBLE" -> "OFFLINE";
            default -> "ONLINE";
        };
    }

    public LocalDateTime getLastSeen() {
        return lastSeen;
    }

    public void setLastSeen(LocalDateTime lastSeen) {
        this.lastSeen = lastSeen;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }
}
