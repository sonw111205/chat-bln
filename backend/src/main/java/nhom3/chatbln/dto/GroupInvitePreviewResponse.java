package nhom3.chatbln.dto;

public class GroupInvitePreviewResponse {
    private Long conversationId;
    private String name;
    private String groupVisibility;
    private String inviteCode;
    private Integer memberCount;
    private Boolean alreadyMember;
    private String joinStatus;

    public GroupInvitePreviewResponse() {
    }

    public GroupInvitePreviewResponse(Long conversationId, String name, String groupVisibility,
                                      String inviteCode, Integer memberCount,
                                      Boolean alreadyMember, String joinStatus) {
        this.conversationId = conversationId;
        this.name = name;
        this.groupVisibility = groupVisibility;
        this.inviteCode = inviteCode;
        this.memberCount = memberCount;
        this.alreadyMember = alreadyMember;
        this.joinStatus = joinStatus;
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

    public String getInviteCode() {
        return inviteCode;
    }

    public Integer getMemberCount() {
        return memberCount;
    }

    public Boolean getAlreadyMember() {
        return alreadyMember;
    }

    public String getJoinStatus() {
        return joinStatus;
    }
}
