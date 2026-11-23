import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  ConversationItemResponse,
  ConversationResponse,
  FriendResponse,
  FriendshipResponse,
  MessageDto,
  MessageHistoryResponse,
  UpdateProfilePayload,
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

  getConversations(): Observable<ConversationItemResponse[]> {
    return this.http.get<ConversationItemResponse[]>(`${environment.apiUrl}/conversations`);
  }

  createPrivateConversation(targetUserId: number): Observable<ConversationResponse> {
    return this.http.post<ConversationResponse>(`${environment.apiUrl}/conversations/private`, {
      targetUserId
    });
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

  sendMessage(conversationId: number, content: string): Observable<MessageDto> {
    return this.http.post<MessageDto>(
      `${environment.apiUrl}/conversations/${conversationId}/messages`,
      { content }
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

  searchUsers(keyword: string): Observable<UserSearchResponse[]> {
    const params = new HttpParams().set('keyword', keyword);
    return this.http.get<UserSearchResponse[]>(`${environment.apiUrl}/users/search`, { params });
  }
}
