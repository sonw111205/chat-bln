import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ConversationItemResponse,
  ConversationResponse,
  DeleteMessagesResponse,
  FriendResponse,
  FriendshipResponse,
  GroupInvitePreviewResponse,
  GroupJoinRequestDto,
  GroupMemberDto,
  GroupVisibilityType,
  JoinGroupResponse,
  MessageDeleteMode,
  MessageDto,
  MessageHistoryResponse,
  SendMessageAttachment,
  UpdateProfilePayload,
  UploadResponse,
  UserProfileResponse,
  UserSearchResponse
} from '../models/chat.models';

@Injectable({
  providedIn: 'root'
})
export class ChatService {
  constructor(private http: HttpClient) {}

  getMyProfile(): Observable<UserProfileResponse> {
    return this.http.get<UserProfileResponse>(`${environment.apiUrl}/users/me`);
  }

  updateMyProfile(payload: UpdateProfilePayload): Observable<UserProfileResponse> {
    return this.http.put<UserProfileResponse>(`${environment.apiUrl}/users/me`, payload);
  }

  updateMyPresence(presenceStatus: string): Observable<UserProfileResponse> {
    return this.http.put<UserProfileResponse>(`${environment.apiUrl}/users/me/presence`, {
      presenceStatus
    });
  }

  getConversations(): Observable<ConversationItemResponse[]> {
    return this.http.get<ConversationItemResponse[]>(`${environment.apiUrl}/conversations`);
  }

  createPrivateConversation(targetUserId: number): Observable<ConversationResponse> {
    return this.http.post<ConversationResponse>(`${environment.apiUrl}/conversations/private`, {
      targetUserId
    });
  }

  createGroupConversation(
    name: string,
    memberIds: number[],
    groupVisibility: GroupVisibilityType = 'PUBLIC'
  ): Observable<ConversationResponse> {
    return this.http.post<ConversationResponse>(`${environment.apiUrl}/conversations/group`, {
      name,
      memberIds,
      groupVisibility
    });
  }

  updateGroupVisibility(
    conversationId: number,
    groupVisibility: GroupVisibilityType
  ): Observable<ConversationResponse> {
    return this.http.put<ConversationResponse>(
      `${environment.apiUrl}/conversations/${conversationId}/visibility`,
      { groupVisibility }
    );
  }

  regenerateInviteCode(
    conversationId: number
  ): Observable<{ conversationId: number; inviteCode: string; groupVisibility: string }> {
    return this.http.post<{ conversationId: number; inviteCode: string; groupVisibility: string }>(
      `${environment.apiUrl}/conversations/${conversationId}/invite-code/regenerate`,
      {}
    );
  }

  updateGroupMemberRole(
    conversationId: number,
    targetUserId: number,
    role: 'DEPUTY' | 'MEMBER'
  ): Observable<GroupMemberDto[]> {
    return this.http.put<GroupMemberDto[]>(
      `${environment.apiUrl}/conversations/${conversationId}/members/${targetUserId}/role`,
      { role }
    );
  }

  transferGroupLeadership(
    conversationId: number,
    newLeaderUserId: number
  ): Observable<GroupMemberDto[]> {
    return this.http.put<GroupMemberDto[]>(
      `${environment.apiUrl}/conversations/${conversationId}/leader`,
      { newLeaderUserId }
    );
  }

  getGroupInvitePreview(inviteCode: string): Observable<GroupInvitePreviewResponse> {
    return this.http.get<GroupInvitePreviewResponse>(
      `${environment.apiUrl}/conversations/invite/${encodeURIComponent(inviteCode)}`
    );
  }

  joinGroupByInviteCode(inviteCode: string): Observable<JoinGroupResponse> {
    return this.http.post<JoinGroupResponse>(
      `${environment.apiUrl}/conversations/join/${encodeURIComponent(inviteCode)}`,
      {}
    );
  }

  getPendingGroupJoinRequests(conversationId: number): Observable<GroupJoinRequestDto[]> {
    return this.http.get<GroupJoinRequestDto[]>(
      `${environment.apiUrl}/conversations/${conversationId}/join-requests`
    );
  }

  approveGroupJoinRequest(conversationId: number, requestId: number): Observable<GroupJoinRequestDto> {
    return this.http.put<GroupJoinRequestDto>(
      `${environment.apiUrl}/conversations/${conversationId}/join-requests/${requestId}/approve`,
      {}
    );
  }

  rejectGroupJoinRequest(conversationId: number, requestId: number): Observable<GroupJoinRequestDto> {
    return this.http.put<GroupJoinRequestDto>(
      `${environment.apiUrl}/conversations/${conversationId}/join-requests/${requestId}/reject`,
      {}
    );
  }

  deleteConversation(conversationId: number): Observable<{ deleted: boolean; conversationId: number }> {
    return this.http.delete<{ deleted: boolean; conversationId: number }>(
      `${environment.apiUrl}/conversations/${conversationId}`
    );
  }

  getConversationMembers(conversationId: number): Observable<GroupMemberDto[]> {
    return this.http.get<GroupMemberDto[]>(
      `${environment.apiUrl}/conversations/${conversationId}/members`
    );
  }

  deleteMessages(
    conversationId: number,
    messageIds: number[],
    mode: MessageDeleteMode
  ): Observable<DeleteMessagesResponse> {
    return this.http.post<DeleteMessagesResponse>(
      `${environment.apiUrl}/conversations/${conversationId}/messages/delete`,
      { messageIds, mode }
    );
  }

  getMessages(conversationId: number, before?: number, limit = 30): Observable<MessageHistoryResponse> {
    let params = new HttpParams().set('limit', limit.toString());
    if (before) {
      params = params.set('before', before.toString());
    }
    return this.http.get<MessageHistoryResponse>(
      `${environment.apiUrl}/conversations/${conversationId}/messages`,
      { params }
    );
  }

  resolveAssetUrl(url?: string): string {
    if (!url) return '';
    if (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('data:') || url.startsWith('/avatars/')) {
      return url;
    }
    const baseOrigin = environment.apiUrl.replace(/\/api\/?$/, '');
    return url.startsWith('/') ? `${baseOrigin}${url}` : `${baseOrigin}/${url}`;
  }

  uploadFile(file: File): Observable<UploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<UploadResponse>(`${environment.apiUrl}/uploads`, formData);
  }

  sendMessage(conversationId: number, content: string, attachment?: SendMessageAttachment): Observable<MessageDto> {
    return this.http.post<MessageDto>(
      `${environment.apiUrl}/conversations/${conversationId}/messages`,
      {
        content,
        attachmentUrl: attachment?.attachmentUrl || null,
        attachmentType: attachment?.attachmentType || null,
        attachmentName: attachment?.attachmentName || null,
        attachmentSize: attachment?.attachmentSize || null
      }
    );
  }

  getFriends(): Observable<FriendResponse[]> {
    return this.http.get<FriendResponse[]>(`${environment.apiUrl}/friends`);
  }

  getReceivedFriendRequests(): Observable<FriendshipResponse[]> {
    return this.http.get<FriendshipResponse[]>(`${environment.apiUrl}/friends/requests/received`);
  }

  getSentFriendRequests(): Observable<FriendshipResponse[]> {
    return this.http.get<FriendshipResponse[]>(`${environment.apiUrl}/friends/requests/sent`);
  }

  sendFriendRequest(targetUserId: number): Observable<FriendshipResponse> {
    return this.http.post<FriendshipResponse>(`${environment.apiUrl}/friends/request`, {
      targetUserId
    });
  }

  acceptFriendRequest(friendshipId: number): Observable<FriendshipResponse> {
    return this.http.put<FriendshipResponse>(
      `${environment.apiUrl}/friends/${friendshipId}/accept`,
      {}
    );
  }

  rejectFriendRequest(friendshipId: number): Observable<FriendshipResponse> {
    return this.http.put<FriendshipResponse>(
      `${environment.apiUrl}/friends/${friendshipId}/reject`,
      {}
    );
  }

  cancelSentFriendRequest(friendshipId: number): Observable<{ cancelled: boolean; friendshipId: number }> {
    return this.http.delete<{ cancelled: boolean; friendshipId: number }>(
      `${environment.apiUrl}/friends/requests/${friendshipId}`
    );
  }

  unfriend(targetUserId: number): Observable<{ unfriended: boolean; targetUserId: number }> {
    return this.http.delete<{ unfriended: boolean; targetUserId: number }>(
      `${environment.apiUrl}/friends/${targetUserId}`
    );
  }

  searchUsers(keyword: string): Observable<UserSearchResponse[]> {
    const params = new HttpParams().set('keyword', keyword);
    return this.http.get<UserSearchResponse[]>(`${environment.apiUrl}/users/search`, { params });
  }
}
