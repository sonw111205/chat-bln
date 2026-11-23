export interface AuthResponse {
  id: number;
  username: string;
  fullName: string;
  token: string;
  tokenType: string;
}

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
  lastSeen?: string;
}

export interface FriendResponse {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
  isOnline: boolean;
  lastSeen?: string;
}

export interface FriendshipResponse {
  id: number;
  requesterId: number;
  addresseeId: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED';
  createdAt: string;
}

export interface UserSearchResponse {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
  isOnline: boolean;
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

export interface ConversationItemResponse {
  id: number;
  name?: string;
  type: 'PRIVATE' | 'GROUP';
  avatarUrl?: string;
  isOnline?: boolean;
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
}

export interface SenderDto {
  id: number;
  username: string;
  fullName: string;
  avatarUrl?: string;
}

export interface MessageDto {
  id: number;
  conversationId: number;
  sender: SenderDto;
  content: string;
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
