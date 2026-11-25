package nhom3.chatbln.dto;

public class FriendshipEventDto {
    private String type;
    private Long actorUserId;
    private Long targetUserId;

    public FriendshipEventDto() {
    }

    public FriendshipEventDto(String type, Long actorUserId, Long targetUserId) {
        this.type = type;
        this.actorUserId = actorUserId;
        this.targetUserId = targetUserId;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public Long getActorUserId() {
        return actorUserId;
    }

    public void setActorUserId(Long actorUserId) {
        this.actorUserId = actorUserId;
    }

    public Long getTargetUserId() {
        return targetUserId;
    }

    public void setTargetUserId(Long targetUserId) {
        this.targetUserId = targetUserId;
    }
}
