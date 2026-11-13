package nhom3.chatbln.dto;

public class AuthResponse {

    private Long id;
    private String username;
    private String fullName;
    private String token;
    private String tokenType;

    public AuthResponse() {
    }

    public AuthResponse(
            Long id,
            String username,
            String fullName,
            String token) {

        this.id = id;
        this.username = username;
        this.fullName = fullName;
        this.token = token;
        this.tokenType = "Bearer";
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

    public String getToken() {
        return token;
    }

    public String getTokenType() {
        return tokenType;
    }
}