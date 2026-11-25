export interface AuthResponse {
  id: number;
  username: string;
  fullName: string;
  token: string;
  tokenType: string;
}

export type PresenceStatusType = 'ONLINE' | 'IDLE' | 'SLEEP' | 'DND' | 'OFFLINE';

export interface UserProfileResponse {
  id: number;
  username: string;
  fullName: string;
  email?: string;
  phone?: string;
  gender?: string;
  dob?: string;
  bio?: string;
  avatarUrl?: string;
  isOnline: boolean;
  presenceStatus?: PresenceStatusType | string;
  lastSeen?: string;
}

export interface UpdateProfilePayload {
  fullName?: string;
  email?: string;
  phone?: string;
  gender?: string;
  dob?: string | null;
  bio?: string;
  avatarUrl?: string;
}

export interface PresenceEvent {
  userId: number;
  username: string;
  isOnline: boolean;
  presenceStatus?: PresenceStatusType | string;
  lastSeen?: string;
}

export interface FriendResponse {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
  isOnline: boolean;
  presenceStatus?: PresenceStatusType | string;
  lastSeen?: string;
}

export interface FriendshipResponse {
  id: number;
  requesterId: number;
  requesterUsername?: string;
  requesterFullName?: string;
  requesterAvatarUrl?: string;
  addresseeId: number;
  addresseeUsername?: string;
  addresseeFullName?: string;
  addresseeAvatarUrl?: string;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: string;
}

export interface UserSearchResponse {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
  isOnline: boolean;
  presenceStatus?: PresenceStatusType | string;
  isFriend: boolean;
  friendshipStatus?: string;
}

export interface ConversationResponse {
  id: number;
  name?: string;
  type: 'PRIVATE' | 'GROUP';
  createdById?: number;
  createdAt: string;
}

export interface GroupMemberDto {
  id: number;
  username: string;
  fullName?: string;
  avatarUrl?: string;
  role: 'ADMIN' | 'MEMBER' | string;
  isOnline?: boolean;
  presenceStatus?: PresenceStatusType | string;
  lastSeen?: string;
  joinedAt?: string;
}

export interface FriendshipEventDto {
  type: 'FRIEND_REQUESTED' | 'FRIEND_ACCEPTED' | 'FRIEND_REJECTED' | 'UNFRIENDED' | string;
  actorUserId: number;
  targetUserId: number;
}

export interface ConversationItemResponse {
  id: number;
  name?: string;
  type: 'PRIVATE' | 'GROUP';
  avatarUrl?: string;
  isOnline?: boolean;
  presenceStatus?: PresenceStatusType | string;
  targetUserId?: number;
  targetUsername?: string;
  email?: string;
  phone?: string;
  gender?: string;
  dob?: string;
  bio?: string;
  lastSeen?: string;
  lastMessage?: string;
  lastMessageSenderName?: string;
  lastMessageSenderUsername?: string;
  lastMessageTime?: string;
  currentUserRole?: 'ADMIN' | 'MEMBER' | string;
  memberCount?: number;
  members?: GroupMemberDto[];
  isFriend?: boolean;
  friendshipStatus?: string | null;
}

export type MessageDeleteMode = 'FOR_ME' | 'FOR_EVERYONE';

export interface DeleteMessagesResponse {
  conversationId: number;
  mode: MessageDeleteMode;
  deletedIds: number[];
  lastMessage?: string;
  lastMessageSenderName?: string;
  lastMessageSenderUsername?: string;
  lastMessageTime?: string;
}

export interface SenderDto {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
}

export interface UploadResponse {
  url: string;
  fileName: string;
  fileSize: string;
  contentType: string;
  kind: 'IMAGE' | 'VIDEO' | 'FILE';
}

export interface SendMessageAttachment {
  attachmentUrl?: string;
  attachmentType?: 'IMAGE' | 'VIDEO' | 'FILE' | 'LINK' | string;
  attachmentName?: string;
  attachmentSize?: string;
}

export interface MessageDto {
  id: number;
  conversationId: number;
  sender: SenderDto;
  content: string;
  attachmentUrl?: string;
  attachmentType?: string;
  attachmentName?: string;
  attachmentSize?: string;
  createdAt: string;
}

export interface MessageHistoryResponse {
  conversationId: number;
  conversationType: 'PRIVATE' | 'GROUP';
  messages: MessageDto[];
  size: number;
  hasMore: boolean;
  oldestMessageId?: number;
}
