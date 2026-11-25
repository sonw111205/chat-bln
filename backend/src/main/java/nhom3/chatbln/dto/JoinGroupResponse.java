package nhom3.chatbln.dto;

public class JoinGroupResponse {
    private Long conversationId;
    private String name;
    private String groupVisibility;
    private String status;
    private String message;

    public JoinGroupResponse() {
    }

    public JoinGroupResponse(Long conversationId, String name, String groupVisibility,
                             String status, String message) {
        this.conversationId = conversationId;
        this.name = name;
        this.groupVisibility = groupVisibility;
        this.status = status;
        this.message = message;
    }

    public Long getConversationId() {
        return conversationId;
    }

    public String getName() {
        return name;
    }

    public String getGroupVisibility() {
        return groupVisibility;
    }

    public String getStatus() {
        return status;
    }

    public String getMessage() {
        return message;
    }
}
