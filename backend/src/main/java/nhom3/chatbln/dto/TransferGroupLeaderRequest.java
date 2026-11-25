package nhom3.chatbln.dto;

import jakarta.validation.constraints.NotNull;

public class TransferGroupLeaderRequest {

    @NotNull(message = "Vui lòng chọn thành viên làm Trưởng nhóm mới")
    private Long newLeaderUserId;

    public TransferGroupLeaderRequest() {
    }

    public Long getNewLeaderUserId() {
        return newLeaderUserId;
    }

    public void setNewLeaderUserId(Long newLeaderUserId) {
        this.newLeaderUserId = newLeaderUserId;
    }
}
