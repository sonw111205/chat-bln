package nhom3.chatbln.dto;

import jakarta.validation.constraints.NotBlank;

public class UpdateGroupVisibilityRequest {

    @NotBlank(message = "Loại nhóm không được để trống")
    private String groupVisibility;

    public UpdateGroupVisibilityRequest() {
    }

    public String getGroupVisibility() {
        return groupVisibility;
    }

    public void setGroupVisibility(String groupVisibility) {
        this.groupVisibility = groupVisibility;
    }
}
