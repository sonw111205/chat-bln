package nhom3.chatbln.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class CreatePrivateConversationRequest {

    @NotNull(message = "ID người dùng không được để trống")
    @Positive(message = "ID người dùng phải lớn hơn 0")
    private Long targetUserId;

    public Long getTargetUserId() {
        return targetUserId;
    }

    public void setTargetUserId(Long targetUserId) {
        this.targetUserId = targetUserId;
    }
}