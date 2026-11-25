package nhom3.chatbln.dto;

import jakarta.validation.constraints.NotBlank;

public class UpdatePresenceRequest {

    @NotBlank(message = "Trạng thái hoạt động không được để trống")
    private String presenceStatus;

    public String getPresenceStatus() {
        return presenceStatus;
    }

    public void setPresenceStatus(String presenceStatus) {
        this.presenceStatus = presenceStatus;
    }
}
