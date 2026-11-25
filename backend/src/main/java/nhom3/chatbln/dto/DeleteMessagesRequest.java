package nhom3.chatbln.dto;

import jakarta.validation.constraints.NotEmpty;
import java.util.List;

public class DeleteMessagesRequest {

    @NotEmpty(message = "Danh sách tin nhắn cần xóa không được để trống")
    private List<Long> messageIds;

    // FOR_ME (ẩn ở phía người gọi) | FOR_EVERYONE (xóa vĩnh viễn và đồng bộ realtime)
    private String mode = "FOR_ME";

    public DeleteMessagesRequest() {
    }

    public DeleteMessagesRequest(List<Long> messageIds, String mode) {
        this.messageIds = messageIds;
        this.mode = mode;
    }

    public List<Long> getMessageIds() {
        return messageIds;
    }

    public void setMessageIds(List<Long> messageIds) {
        this.messageIds = messageIds;
    }

    public String getMode() {
        return mode;
    }

    public void setMode(String mode) {
        this.mode = mode;
    }
}
