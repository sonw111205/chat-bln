package nhom3.chatbln.dto;

import jakarta.validation.constraints.NotBlank;

public class UpdateMemberRoleRequest {

    @NotBlank(message = "Vai trò không được để trống")
    private String role;

    public UpdateMemberRoleRequest() {
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }
}
