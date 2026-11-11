package nhom3.chatbln.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;

public class FriendRequestDto {

    @NotNull(message = "ID người nhận không được để trống")
    @Positive(message = "ID người nhận phải lớn hơn 0")
    private Long targetUserId;

    public Long getTargetUserId() {
        return targetUserId;
    }

    public void setTargetUserId(Long targetUserId) {
        this.targetUserId = targetUserId;
    }
}