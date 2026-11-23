import { Component, OnInit, OnDestroy, ElementRef, ViewChild, AfterViewChecked, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.service';
import { WebSocketService } from '../../services/websocket.service';
import { MessageDto, PresenceEvent, UserSearchResponse } from '../../models/chat.models';

export interface Message {
  id: number;
  sender: 'me' | 'other';
  senderName?: string;
  senderUsername?: string;
  senderAvatar?: string;
  text: string;
  time: string;
  status?: 'sent' | 'delivered' | 'read';
  imageUrl?: string;
  file?: SharedFile;
}

export interface SharedFile {
  name: string;
  size: string;
  type: string;
  date: string;
  dataUrl?: string;
}

export interface Conversation {
  id: number;
  name: string;
  targetUserId?: number;
  targetUsername?: string;
  avatar: string;
  online: boolean;
  statusText?: string;
  unreadCount: number;
  isMuted?: boolean;
  isPinned?: boolean;
  isBlocked?: boolean;
  isGroup?: boolean;
  members?: string[];
  gender: 'Nam' | 'Nữ' | 'Khác';
  dob: string;
  phone: string;
  email: string;
  bio: string;
  sharedImages: string[];
  sharedFiles: SharedFile[];
  messages: Message[];
}

export interface Contact {
  id: number;
  name: string;
  avatar: string;
  phone: string;
  online: boolean;
  department: string;
}

export interface UserProfile {
  id: number;
  username: string;
  displayName: string;
  email: string;
  phone: string;
  gender: 'Nam' | 'Nữ' | 'Khác';
  dob: string;
  bio: string;
  avatar: string;
}

@Component({
  selector: 'app-chat',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './chat.html',
  styleUrl: './chat.css'
})
export class ChatComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('chatScrollContainer') private chatScrollContainer!: ElementRef;
  @ViewChild('sidebarSearchInput') private sidebarSearchInput?: ElementRef<HTMLInputElement>;
  @ViewChild('inChatSearchInput') private inChatSearchInput?: ElementRef<HTMLInputElement>;

  // Quản lý trạng thái Profile Modal
  showProfileModal: boolean = false;
  isEditingProfile: boolean = false;
  profileSaveSuccess: boolean = false;

  // Tìm kiếm trong cuộc hội thoại, Emoji picker & Tạo nhóm
  showInChatSearch: boolean = false;
  inChatSearchTerm: string = '';
  showEmojiPicker: boolean = false;
  readonly emojis: string[] = ['😀', '😂', '😍', '👍', '❤️', '🎉', '😢', '🙏', '🔥', '😎', '🥳', '👌'];
  showCreateGroupModal: boolean = false;
  groupNameInput: string = '';
  selectedGroupMembers: string[] = [];

  // Gửi lời mời kết bạn & xác nhận kết bạn
  showAddFriendModal: boolean = false;
  friendSearchKeyword: string = '';
  friendSearchResults: UserSearchResponse[] = [];
  friendSearchLoading: boolean = false;
  friendActionMessage: string = '';
  receivedRequests: Array<{
    friendshipId: number;
    userId: number;
    username: string;
    fullName: string;
    avatar: string;
  }> = [];

  // Bật/tắt Cột 4 (tự ẩn ở màn hình hẹp < 1220px để không bóp khung chat)
  showFriendDetails: boolean = typeof window !== 'undefined' ? window.innerWidth >= 1220 : true;

  // Thông báo nhanh dạng toast
  toastMessage: string = '';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  isSavingProfile: boolean = false;

  // Dữ liệu người dùng hiện tại (My Profile)
  currentUser: UserProfile = {
    id: 101,
    username: 'hieuee111',
    displayName: 'Hiếu Thắm',
    email: 'hieutham7@gmail.com',
    phone: '0968 888 999',
    gender: 'Nam',
    dob: '2003-06-18',
    bio: 'Fullstack Web Developer • Thành viên dự án Chat BLN. Đang xây dựng giao diện ứng dụng nhắn tin trực tuyến.',
    avatar: '/avatars/default-avatar.svg'
  };

  // Form tạm dùng khi chỉnh sửa hồ sơ cá nhân
  editFormData: UserProfile = { ...this.currentUser };

  // Danh sách avatar mẫu để người dùng chọn nhanh khi sửa profile
  presetAvatars: string[] = [
    '/avatars/default-avatar.svg',
    '/avatars/avatar-blue.svg',
    '/avatars/avatar-green.svg',
    '/avatars/avatar-purple.svg',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=CurrentUser',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver'
  ];

  activeTab: 'messages' | 'contacts' = 'messages';
  searchTerm: string = '';
  newMessageText: string = '';
  private shouldScrollToBottom: boolean = false;

  conversations: Conversation[] = [];
  contacts: Contact[] = [];
  activeChat: Conversation | null = null;

  private readonly DEMO_SEED_CONVERSATIONS: Conversation[] = [
    {
      id: 1,
      name: 'Nguyễn Văn Sơn',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SonNguyen',
      online: true,
      statusText: 'Đang hoạt động',
      unreadCount: 2,
      gender: 'Nam',
      dob: '15/08/2002',
      phone: '0912 345 678',
      email: 'son.nguyen@chatbln.vn',
      bio: 'Backend Developer đam mê Java Spring Boot, MySQL và kiến trúc Microservices.',
      sharedImages: [],
      sharedFiles: [
        { name: 'db_schema_bln.sql', size: '256 KB', type: 'SQL', date: '04/11/2026' },
        { name: 'api_documentation_v1.pdf', size: '1.4 MB', type: 'PDF', date: '02/11/2026' },
        { name: 'backend_config_dev.env', size: '4 KB', type: 'ENV', date: '01/11/2026' }
      ],
      messages: [
        { id: 1, sender: 'other', text: 'Chào bạn, dự án Chat BLN đã cấu hình xong phần backend rồi nhé!', time: '09:15', status: 'read' },
        { id: 2, sender: 'me', text: 'Tuyệt vời Sơn ơi, phần giao diện Angular frontend mình cũng đang hoàn thiện các cột và hồ sơ cá nhân.', time: '09:18', status: 'read' },
        { id: 3, sender: 'other', text: 'Nhớ đồng bộ giao diện đăng nhập và chat để test kết nối WebSocket nhé.', time: '09:20', status: 'read' },
        { id: 4, sender: 'other', text: 'Bạn push code lên nhánh main luôn nha!', time: '09:21', status: 'read' }
      ]
    },
    {
      id: 2,
      name: 'Trần Thị Mai',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=MaiTran',
      online: true,
      statusText: 'Đang hoạt động',
      unreadCount: 0,
      gender: 'Nữ',
      dob: '24/11/2003',
      phone: '0987 654 321',
      email: 'mai.tran@chatbln.vn',
      bio: 'UI/UX Designer & Frontend Developer. Yêu thích thiết kế giao diện đơn giản, tinh tế và trải nghiệm người dùng tối ưu ✨',
      sharedImages: [],
      sharedFiles: [
        { name: 'chat_bln_ui_figma.zip', size: '4.8 MB', type: 'ZIP', date: '03/11/2026' },
        { name: 'design_tokens_colors.json', size: '32 KB', type: 'JSON', date: '31/10/2026' }
      ],
      messages: [
        { id: 1, sender: 'other', text: 'Hôm nay mình họp nhóm lúc 3h chiều đúng không cậu?', time: '08:30', status: 'read' },
        { id: 2, sender: 'me', text: 'Đúng rồi Mai, 3h trên Google Meet nhé.', time: '08:35', status: 'read' },
        { id: 3, sender: 'other', text: 'Oke, mình chuẩn bị slide báo cáo giao diện xong hết rồi nè.', time: '08:36', status: 'read' }
      ]
    }
  ];

  constructor(
    private router: Router,
    private authService: AuthService,
    private chatService: ChatService,
    private wsService: WebSocketService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    const authUser = this.authService.getCurrentUser();
    if (!authUser) {
      this.router.navigate(['/login']);
      return;
    }

    const realFullName = authUser.fullName ||
      (authUser.lastName && authUser.firstName ? `${authUser.lastName} ${authUser.firstName}` : authUser.username);

    this.currentUser.id = authUser.id || Date.now();
    this.currentUser.username = authUser.username;
    this.currentUser.displayName = realFullName;
    this.currentUser.email = authUser.email || '';
    this.currentUser.dob = authUser.dob || '';
    this.currentUser.phone = authUser.phone || '';
    this.currentUser.gender = authUser.gender || 'Nam';
    this.currentUser.bio = authUser.bio || '';
    this.currentUser.avatar = authUser.avatar || '/avatars/default-avatar.svg';
    this.editFormData = { ...this.currentUser };

    this.loadUserConversations(authUser.username);
    this.loadUserContacts(authUser.username);
    this.loadReceivedFriendRequests();

    if (this.authService.getToken()) {
      this.loadMyProfileFromServer();
      this.wsService.subscribe(`/topic/users/${this.currentUser.username}`, (dto: MessageDto) => {
        this.handleIncomingRealtimeMessage(dto);
      });
      this.wsService.subscribe('/topic/presence', (ev: PresenceEvent) => {
        this.handlePresenceEvent(ev);
      });
      this.wsService.connect();
    } else if (this.conversations.length > 0) {
      this.selectChat(this.conversations[0]);
    }
  }

  get totalUnreadCount(): number {
    return this.conversations.reduce((sum, c) => sum + (c.isMuted ? 0 : (c.unreadCount || 0)), 0);
  }

  showToast(message: string): void {
    this.toastMessage = message;
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.syncView();
    this.toastTimer = setTimeout(() => {
      this.toastMessage = '';
      this.syncView();
    }, 3000);
  }

  startVoiceCall(): void {
    if (!this.activeChat) return;
    this.showToast(`Cuộc gọi thoại tới ${this.activeChat.name} đang được phát triển.`);
  }

  startVideoCall(): void {
    if (!this.activeChat) return;
    this.showToast(`Cuộc gọi video tới ${this.activeChat.name} đang được phát triển.`);
  }

  formatPresenceStatus(isOnline?: boolean, lastSeen?: string): string {
    if (isOnline) return 'Đang hoạt động';
    if (!lastSeen) return 'Ngoại tuyến';
    const d = new Date(lastSeen);
    if (isNaN(d.getTime())) return 'Ngoại tuyến';
    const diffMin = Math.floor((Date.now() - d.getTime()) / 60000);
    if (diffMin < 1) return 'Hoạt động vừa xong';
    if (diffMin < 60) return `Hoạt động ${diffMin} phút trước`;
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) return `Hoạt động ${diffHr} giờ trước`;
    return `Hoạt động ${Math.floor(diffHr / 24)} ngày trước`;
  }

  private loadMyProfileFromServer(): void {
    this.chatService.getMyProfile().subscribe({
      next: profile => {
        this.currentUser = {
          id: profile.id,
          username: profile.username,
          displayName: profile.fullName || profile.username,
          email: profile.email || '',
          phone: profile.phone || '',
          gender: (profile.gender as 'Nam' | 'Nữ' | 'Khác') || 'Khác',
          dob: profile.dob || '',
          bio: profile.bio || '',
          avatar: profile.avatarUrl || '/avatars/default-avatar.svg'
        };
        this.editFormData = { ...this.currentUser };
        this.authService.updateUserProfile({
          username: this.currentUser.username,
          fullName: this.currentUser.displayName,
          email: this.currentUser.email,
          phone: this.currentUser.phone,
          gender: this.currentUser.gender,
          dob: this.currentUser.dob,
          bio: this.currentUser.bio,
          avatar: this.currentUser.avatar
        });
        this.syncView();
      },
      error: () => {}
    });
  }

  private handlePresenceEvent(ev: PresenceEvent): void {
    if (!ev || !ev.userId) return;
    const statusText = this.formatPresenceStatus(ev.isOnline, ev.lastSeen);
    let changed = false;

    for (const conv of this.conversations) {
      if (!conv.isGroup && conv.targetUserId === ev.userId) {
        conv.online = !!ev.isOnline;
        conv.statusText = statusText;
        changed = true;
      }
    }

    for (const contact of this.contacts) {
      if (contact.id === ev.userId) {
        contact.online = !!ev.isOnline;
        changed = true;
      }
    }

    if (changed) {
      this.syncView();
    }
  }

  private syncView(): void {
    try {
      this.cdr.markForCheck();
      this.cdr.detectChanges();
    } catch {}
  }

  private enrichConversationUsernames(): void {
    if (!this.contacts.length || !this.conversations.length) return;
    for (const conv of this.conversations) {
      if (conv.targetUserId && !conv.targetUsername) {
        const match = this.contacts.find(c => c.id === conv.targetUserId);
        if (match?.department) {
          conv.targetUsername = match.department.replace(/^@/, '');
        }
      }
    }
  }

  private handleIncomingRealtimeMessage(dto: MessageDto): void {
    if (!dto || typeof dto.id !== 'number' || typeof dto.conversationId !== 'number') return;

    const conv = this.conversations.find(c => c.id === dto.conversationId);
    if (!conv) {
      // Hội thoại mới do người kia vừa khởi tạo -> tải lại danh sách từ server
      this.loadUserConversations(this.currentUser.username, false);
      return;
    }

    if (conv.messages.some(m => m.id === dto.id)) return;

    // Xóa tin nhắn preview tạm (id âm) nếu có trước khi chèn tin thật
    conv.messages = conv.messages.filter(m => m.id > 0);

    const mapped = this.mapBackendMessage(dto);
    conv.messages.push(mapped);

    // Đưa cuộc hội thoại có tin nhắn mới lên đầu
    const idx = this.conversations.indexOf(conv);
    if (idx > 0) {
      this.conversations.splice(idx, 1);
      this.conversations.unshift(conv);
    }

    if (this.activeChat?.id === conv.id) {
      this.shouldScrollToBottom = true;
    } else if (mapped.sender === 'other') {
      conv.unreadCount = (conv.unreadCount || 0) + 1;
    }

    this.syncView();
  }

  ngOnDestroy(): void {
    this.wsService.disconnect();
  }

  private formatBackendTime(iso?: string): string {
    if (!iso) {
      return new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    const d = new Date(iso);
    if (isNaN(d.getTime())) return iso;
    return d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  }

  private mapBackendMessage(dto: MessageDto): Message {
    const isMe = dto.sender?.username?.toLowerCase() === this.currentUser.username.toLowerCase();
    return {
      id: dto.id,
      sender: isMe ? 'me' : 'other',
      senderName: dto.sender?.fullName || dto.sender?.username || '',
      senderUsername: dto.sender?.username || '',
      senderAvatar: dto.sender?.avatarUrl || '/avatars/default-avatar.svg',
      text: dto.content,
      time: this.formatBackendTime(dto.createdAt),
      status: 'read'
    };
  }

  private subscribeConversationTopic(conv: Conversation): void {
    if (!this.authService.getToken()) return;
    this.wsService.subscribe(`/topic/conversations/${conv.id}`, (dto: MessageDto) => {
      this.handleIncomingRealtimeMessage(dto);
    });
  }

  private getConversationsStorageKey(username: string): string {
    return `chat_bln_conversations_${username.toLowerCase()}`;
  }

  private loadUserConversations(username: string, autoSelectFirst: boolean = true): void {
    if (this.authService.getToken()) {
      this.chatService.getConversations().subscribe({
        next: items => {
          const prevActiveId = this.activeChat?.id;
          const prevMap = new Map(this.conversations.map(c => [c.id, c]));

          this.conversations = items.map(item => {
            const existing = prevMap.get(item.id);
            const matchedContact = item.targetUserId
              ? this.contacts.find(c => c.id === item.targetUserId)
              : undefined;
            const isLastFromMe =
              !!item.lastMessageSenderUsername &&
              item.lastMessageSenderUsername.toLowerCase() === this.currentUser.username.toLowerCase();
            const previewMessages: Message[] = item.lastMessage
              ? [{
                  id: -item.id,
                  sender: isLastFromMe ? 'me' : 'other',
                  senderName: item.lastMessageSenderName || item.name || '',
                  senderUsername: item.lastMessageSenderUsername || '',
                  text: item.lastMessage,
                  time: this.formatBackendTime(item.lastMessageTime),
                  status: 'read'
                }]
              : [];

            return {
              id: item.id,
              name: item.name || `Hội thoại #${item.id}`,
              targetUserId: item.targetUserId,
              targetUsername: item.targetUsername || existing?.targetUsername || matchedContact?.department?.replace(/^@/, ''),
              avatar: item.avatarUrl || '/avatars/default-avatar.svg',
              online: !!item.isOnline,
              statusText: item.type === 'GROUP'
                ? 'Nhóm trò chuyện'
                : this.formatPresenceStatus(item.isOnline, item.lastSeen),
              unreadCount: existing?.unreadCount || 0,
              isPinned: existing?.isPinned,
              isMuted: existing?.isMuted,
              isBlocked: existing?.isBlocked,
              isGroup: item.type === 'GROUP',
              gender: (item.gender as 'Nam' | 'Nữ' | 'Khác') || 'Khác',
              dob: item.dob || '',
              phone: item.phone || '',
              email: item.email || '',
              bio: item.bio || '',
              sharedImages: existing?.sharedImages || [],
              sharedFiles: existing?.sharedFiles || [],
              messages: existing && existing.messages.some(m => m.id > 0)
                ? existing.messages
                : previewMessages
            };
          });

          this.enrichConversationUsernames();
          this.conversations.forEach(c => this.subscribeConversationTopic(c));

          if (prevActiveId) {
            const sameActive = this.conversations.find(c => c.id === prevActiveId);
            if (sameActive) {
              this.activeChat = sameActive;
            }
          } else if (autoSelectFirst && this.conversations.length > 0 && !this.activeChat) {
            this.selectChat(this.conversations[0]);
          }

          this.syncView();
        },
        error: () => {
          this.conversations = [];
          this.syncView();
        }
      });
      return;
    }

    const key = this.getConversationsStorageKey(username);
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        this.conversations = JSON.parse(saved);
        return;
      } catch {
        this.conversations = [];
      }
    }

    // Chỉ tài khoản demo hieuee111 mới có dữ liệu hội thoại mẫu
    if (username.toLowerCase() === 'hieuee111') {
      this.conversations = JSON.parse(JSON.stringify(this.DEMO_SEED_CONVERSATIONS));
      this.saveUserConversations();
    } else {
      this.conversations = [];
    }
  }

  private saveUserConversations(): void {
    if (!this.currentUser.username) return;
    const key = this.getConversationsStorageKey(this.currentUser.username);
    localStorage.setItem(key, JSON.stringify(this.conversations));
  }

  private getFriendsStorageKey(username: string): string {
    return `chat_bln_friends_${username.toLowerCase()}`;
  }

  private getFriendUsernames(username: string): string[] {
    const key = this.getFriendsStorageKey(username);
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }

    if (username.toLowerCase() === 'hieuee111') {
      const seed = ['sonw111205'];
      localStorage.setItem(key, JSON.stringify(seed));
      return seed;
    }

    return [];
  }

  private loadUserContacts(username: string): void {
    const friendUsernames = this.getFriendUsernames(username).map(u => u.toLowerCase());
    const users = this.authService.getUsers();
    this.contacts = users
      .filter(u =>
        u.username.toLowerCase() !== username.toLowerCase() &&
        friendUsernames.includes(u.username.toLowerCase())
      )
      .map(u => ({
        id: u.id || Date.now(),
        name: u.fullName || u.username,
        avatar: u.avatar || '/avatars/default-avatar.svg',
        phone: u.phone || '',
        online: true,
        department: `@${u.username}`
      }));
  }

  get searchableNewUsers(): Contact[] {
    const keyword = this.searchTerm.trim().toLowerCase();
    if (!keyword || !this.currentUser.username) return [];

    const friendUsernames = this.getFriendUsernames(this.currentUser.username).map(u => u.toLowerCase());
    return this.authService.getUsers()
      .filter(u =>
        u.username.toLowerCase() !== this.currentUser.username.toLowerCase() &&
        !friendUsernames.includes(u.username.toLowerCase()) &&
        (
          (u.fullName || '').toLowerCase().includes(keyword) ||
          u.username.toLowerCase().includes(keyword)
        )
      )
      .map(u => ({
        id: u.id || Date.now(),
        name: u.fullName || u.username,
        avatar: u.avatar || '/avatars/default-avatar.svg',
        phone: u.phone || '',
        online: true,
        department: `@${u.username}`
      }));
  }

  addFriend(contact: Contact): void {
    const targetUsername = contact.department.replace(/^@/, '').toLowerCase();
    const myUsername = this.currentUser.username.toLowerCase();
    if (!targetUsername || !myUsername) return;

    const myFriends = this.getFriendUsernames(myUsername);
    if (!myFriends.some(u => u.toLowerCase() === targetUsername)) {
      myFriends.push(targetUsername);
      localStorage.setItem(this.getFriendsStorageKey(myUsername), JSON.stringify(myFriends));
    }

    const theirFriends = this.getFriendUsernames(targetUsername);
    if (!theirFriends.some(u => u.toLowerCase() === myUsername)) {
      theirFriends.push(myUsername);
      localStorage.setItem(this.getFriendsStorageKey(targetUsername), JSON.stringify(theirFriends));
    }

    this.loadUserContacts(this.currentUser.username);
  }

  private getReceivedRequestsStorageKey(username: string): string {
    return `chat_bln_friend_requests_${username.toLowerCase()}`;
  }

  loadReceivedFriendRequests(): void {
    const token = this.authService.getToken();
    if (token) {
      this.chatService.getFriends().subscribe({
        next: friends => {
          this.contacts = friends.map(f => ({
            id: f.id,
            name: f.fullName || f.username,
            avatar: f.avatarUrl || '/avatars/default-avatar.svg',
            phone: '',
            online: f.isOnline,
            department: `@${f.username}`
          }));
          this.enrichConversationUsernames();
          this.syncView();
        },
        error: () => {}
      });

      this.chatService.getReceivedFriendRequests().subscribe({
        next: reqs => {
          if (reqs.length === 0) {
            this.receivedRequests = [];
            this.syncView();
            return;
          }
          this.chatService.searchUsers('').subscribe({
            next: users => {
              this.receivedRequests = reqs.map(r => {
                const sender = users.find(u => u.id === r.requesterId);
                return {
                  friendshipId: r.id,
                  userId: r.requesterId,
                  username: sender?.username || `user_${r.requesterId}`,
                  fullName: sender?.fullName || `Người dùng #${r.requesterId}`,
                  avatar: sender?.avatarUrl || '/avatars/default-avatar.svg'
                };
              });
              this.syncView();
            },
            error: () => {
              this.receivedRequests = reqs.map(r => ({
                friendshipId: r.id,
                userId: r.requesterId,
                username: `user_${r.requesterId}`,
                fullName: `Người dùng #${r.requesterId}`,
                avatar: '/avatars/default-avatar.svg'
              }));
              this.syncView();
            }
          });
        },
        error: () => {}
      });
      return;
    }

    try {
      const raw = localStorage.getItem(this.getReceivedRequestsStorageKey(this.currentUser.username));
      this.receivedRequests = raw ? JSON.parse(raw) : [];
    } catch {
      this.receivedRequests = [];
    }
  }

  openAddFriendModal(): void {
    this.friendSearchKeyword = '';
    this.friendSearchResults = [];
    this.friendActionMessage = '';
    this.showAddFriendModal = true;
    this.searchUsersForFriend();
  }

  closeAddFriendModal(): void {
    this.showAddFriendModal = false;
  }

  searchUsersForFriend(): void {
    const keyword = this.friendSearchKeyword.trim();
    const token = this.authService.getToken();

    if (token) {
      this.friendSearchLoading = true;
      this.syncView();
      this.chatService.searchUsers(keyword).subscribe({
        next: users => {
          this.friendSearchResults = users;
          this.friendSearchLoading = false;
          this.syncView();
        },
        error: () => {
          this.friendSearchLoading = false;
          this.friendSearchResults = [];
          this.syncView();
        }
      });
      return;
    }

    const myFriends = this.getFriendUsernames(this.currentUser.username).map(u => u.toLowerCase());
    this.friendSearchResults = this.authService.getUsers()
      .filter(u =>
        u.username.toLowerCase() !== this.currentUser.username.toLowerCase() &&
        (!keyword ||
          (u.fullName || '').toLowerCase().includes(keyword.toLowerCase()) ||
          u.username.toLowerCase().includes(keyword.toLowerCase()))
      )
      .map(u => ({
        id: u.id || Date.now(),
        username: u.username,
        fullName: u.fullName || u.username,
        avatarUrl: u.avatar || '/avatars/default-avatar.svg',
        isOnline: true,
        isFriend: myFriends.includes(u.username.toLowerCase()),
        friendshipStatus: myFriends.includes(u.username.toLowerCase()) ? 'ACCEPTED' : undefined
      }));
  }

  sendFriendRequestToUser(user: UserSearchResponse): void {
    this.friendActionMessage = '';
    const token = this.authService.getToken();

    if (token) {
      this.chatService.sendFriendRequest(user.id).subscribe({
        next: () => {
          user.friendshipStatus = 'PENDING';
          this.friendActionMessage = `Đã gửi lời mời kết bạn tới ${user.fullName || user.username}!`;
          this.syncView();
        },
        error: err => {
          this.friendActionMessage = err?.error?.message || 'Không thể gửi lời mời kết bạn.';
          this.syncView();
        }
      });
      return;
    }

    const key = this.getReceivedRequestsStorageKey(user.username);
    const existing: Array<{ friendshipId: number; userId: number; username: string; fullName: string; avatar: string }> =
      JSON.parse(localStorage.getItem(key) || '[]');
    if (!existing.some(r => r.username.toLowerCase() === this.currentUser.username.toLowerCase())) {
      existing.push({
        friendshipId: Date.now(),
        userId: this.currentUser.id,
        username: this.currentUser.username,
        fullName: this.currentUser.displayName,
        avatar: this.currentUser.avatar
      });
      localStorage.setItem(key, JSON.stringify(existing));
    }
    user.friendshipStatus = 'PENDING';
    this.friendActionMessage = `Đã gửi lời mời kết bạn tới ${user.fullName || user.username}!`;
  }

  acceptFriendRequestItem(req: { friendshipId: number; userId: number; username: string; fullName: string; avatar: string }): void {
    const token = this.authService.getToken();
    if (token) {
      this.chatService.acceptFriendRequest(req.friendshipId).subscribe({
        next: () => {
          this.receivedRequests = this.receivedRequests.filter(r => r.friendshipId !== req.friendshipId);
          this.loadReceivedFriendRequests();
          this.syncView();
        },
        error: err => {
          alert(err?.error?.message || 'Không thể xác nhận lời mời kết bạn.');
        }
      });
      return;
    }

    this.addFriend({
      id: req.userId,
      name: req.fullName,
      avatar: req.avatar,
      phone: '',
      online: true,
      department: `@${req.username}`
    });
    this.receivedRequests = this.receivedRequests.filter(r => r.friendshipId !== req.friendshipId);
    localStorage.setItem(
      this.getReceivedRequestsStorageKey(this.currentUser.username),
      JSON.stringify(this.receivedRequests)
    );
  }

  rejectFriendRequestItem(req: { friendshipId: number; userId: number; username: string; fullName: string; avatar: string }): void {
    const token = this.authService.getToken();
    if (token) {
      this.chatService.rejectFriendRequest(req.friendshipId).subscribe({
        next: () => {
          this.receivedRequests = this.receivedRequests.filter(r => r.friendshipId !== req.friendshipId);
          this.syncView();
        },
        error: err => {
          alert(err?.error?.message || 'Không thể từ chối lời mời kết bạn.');
        }
      });
      return;
    }

    this.receivedRequests = this.receivedRequests.filter(r => r.friendshipId !== req.friendshipId);
    localStorage.setItem(
      this.getReceivedRequestsStorageKey(this.currentUser.username),
      JSON.stringify(this.receivedRequests)
    );
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  // Danh sách hội thoại lọc theo ô tìm kiếm (ưu tiên ghim lên đầu)
  get filteredConversations(): Conversation[] {
    const keyword = this.searchTerm.trim().toLowerCase();
    const list = !keyword
      ? this.conversations
      : this.conversations.filter(c =>
          c.name.toLowerCase().includes(keyword) ||
          (c.messages.length > 0 && c.messages[c.messages.length - 1].text.toLowerCase().includes(keyword))
        );
    return [...list].sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
  }

  get visibleMessages(): Message[] {
    if (!this.activeChat) return [];
    const keyword = this.inChatSearchTerm.trim().toLowerCase();
    if (!this.showInChatSearch || !keyword) {
      return this.activeChat.messages;
    }
    return this.activeChat.messages.filter(m =>
      m.text.toLowerCase().includes(keyword) ||
      (m.file?.name || '').toLowerCase().includes(keyword)
    );
  }

  // Danh sách danh bạ lọc theo ô tìm kiếm
  get filteredContacts(): Contact[] {
    if (!this.searchTerm.trim()) {
      return this.contacts;
    }
    const keyword = this.searchTerm.toLowerCase();
    return this.contacts.filter(c => 
      c.name.toLowerCase().includes(keyword) || 
      c.department.toLowerCase().includes(keyword) ||
      c.phone.includes(keyword)
    );
  }

  getLastMessage(chat: Conversation): Message | null {
    if (!chat.messages || chat.messages.length === 0) return null;
    return chat.messages[chat.messages.length - 1];
  }

  selectChat(chat: Conversation) {
    this.activeChat = chat;
    chat.unreadCount = 0;
    this.showEmojiPicker = false;
    this.showInChatSearch = false;
    this.inChatSearchTerm = '';
    this.shouldScrollToBottom = true;

    if (this.authService.getToken()) {
      this.subscribeConversationTopic(chat);
      this.chatService.getMessages(chat.id).subscribe({
        next: res => {
          chat.messages = (res.messages || []).map(m => this.mapBackendMessage(m));
          this.shouldScrollToBottom = true;
          this.syncView();
        },
        error: () => {
          this.syncView();
        }
      });
    }
  }

  selectContact(contact: Contact) {
    if (this.authService.getToken()) {
      const existing = this.conversations.find(c => !c.isGroup && c.targetUserId === contact.id);
      if (existing) {
        this.activeTab = 'messages';
        this.selectChat(existing);
        return;
      }
      this.chatService.createPrivateConversation(contact.id).subscribe({
        next: res => {
          let conv = this.conversations.find(c => c.id === res.id);
          if (!conv) {
            conv = {
              id: res.id,
              name: contact.name,
              targetUserId: contact.id,
              targetUsername: contact.department?.replace(/^@/, ''),
              avatar: contact.avatar || '/avatars/default-avatar.svg',
              online: contact.online,
              statusText: contact.online ? 'Đang hoạt động' : 'Ngoại tuyến',
              unreadCount: 0,
              gender: 'Khác',
              dob: '',
              phone: contact.phone || '',
              email: '',
              bio: '',
              sharedImages: [],
              sharedFiles: [],
              messages: []
            };
            this.conversations.unshift(conv);
          }
          this.activeTab = 'messages';
          this.selectChat(conv);
          this.syncView();
        },
        error: err => {
          alert(err?.error?.message || 'Không thể mở cuộc trò chuyện.');
        }
      });
      return;
    }

    let existingChat = this.conversations.find(c => c.name === contact.name);
    if (!existingChat) {
      const targetUser = this.authService.getUsers().find(
        u => (u.fullName || u.username) === contact.name
      );
      existingChat = {
        id: Date.now(),
        name: contact.name,
        avatar: contact.avatar,
        online: contact.online,
        statusText: contact.online ? 'Đang hoạt động' : 'Ngoại tuyến',
        unreadCount: 0,
        gender: targetUser?.gender || 'Khác',
        dob: targetUser?.dob || '',
        phone: targetUser?.phone || contact.phone || '',
        email: targetUser?.email || '',
        bio: targetUser?.bio || '',
        sharedImages: [],
        sharedFiles: [],
        messages: []
      };
      this.conversations.unshift(existingChat);
      this.saveUserConversations();
    }
    this.activeTab = 'messages';
    this.selectChat(existingChat);
  }

  toggleFriendDetails() {
    this.showFriendDetails = !this.showFriendDetails;
  }

  // Gửi tin nhắn mới
  sendMessage() {
    const text = this.newMessageText.trim();
    if (!text || !this.activeChat || this.activeChat.isBlocked) return;

    if (this.authService.getToken()) {
      const targetChat = this.activeChat;
      this.newMessageText = '';
      this.showEmojiPicker = false;
      this.syncView();
      this.chatService.sendMessage(targetChat.id, text).subscribe({
        next: dto => {
          targetChat.messages = targetChat.messages.filter(m => m.id > 0);
          if (!targetChat.messages.some(m => m.id === dto.id)) {
            targetChat.messages.push(this.mapBackendMessage(dto));
          }
          const idx = this.conversations.indexOf(targetChat);
          if (idx > 0) {
            this.conversations.splice(idx, 1);
            this.conversations.unshift(targetChat);
          }
          this.shouldScrollToBottom = true;
          this.syncView();
        },
        error: err => {
          this.newMessageText = text;
          this.syncView();
          alert(err?.error?.message || 'Gửi tin nhắn thất bại.');
        }
      });
      return;
    }

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const newMsg: Message = {
      id: Date.now(),
      sender: 'me',
      text: text,
      time: currentTime,
      status: 'read'
    };

    this.activeChat.messages.push(newMsg);
    this.newMessageText = '';
    this.showEmojiPicker = false;
    this.shouldScrollToBottom = true;
    this.saveUserConversations();
  }

  startNewMessage() {
    this.activeTab = 'contacts';
    setTimeout(() => this.sidebarSearchInput?.nativeElement.focus(), 0);
  }

  toggleInChatSearch() {
    this.showInChatSearch = !this.showInChatSearch;
    if (!this.showInChatSearch) {
      this.inChatSearchTerm = '';
    } else {
      setTimeout(() => this.inChatSearchInput?.nativeElement.focus(), 0);
    }
  }

  toggleEmojiPicker() {
    if (this.activeChat?.isBlocked) return;
    this.showEmojiPicker = !this.showEmojiPicker;
  }

  insertEmoji(emoji: string) {
    this.newMessageText += emoji;
  }

  onImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.activeChat || this.activeChat.isBlocked) return;

    const reader = new FileReader();
    reader.onload = () => {
      if (!this.activeChat || typeof reader.result !== 'string') return;
      const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      this.activeChat.messages.push({
        id: Date.now(),
        sender: 'me',
        text: '[Hình ảnh]',
        time: currentTime,
        status: 'read',
        imageUrl: reader.result
      });
      this.activeChat.sharedImages.unshift(reader.result);
      this.shouldScrollToBottom = true;
      this.saveUserConversations();
      this.syncView();
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.activeChat || this.activeChat.isBlocked) return;

    const sizeLabel = file.size >= 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const dateLabel = new Date().toLocaleDateString('vi-VN');

    const reader = new FileReader();
    reader.onload = () => {
      if (!this.activeChat) return;
      const sharedFile: SharedFile = {
        name: file.name,
        size: sizeLabel,
        type: file.type || 'file',
        date: dateLabel,
        dataUrl: typeof reader.result === 'string' ? reader.result : undefined
      };
      const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      this.activeChat.messages.push({
        id: Date.now(),
        sender: 'me',
        text: `[Tệp] ${file.name}`,
        time: currentTime,
        status: 'read',
        file: sharedFile
      });
      this.activeChat.sharedFiles.unshift(sharedFile);
      this.shouldScrollToBottom = true;
      this.saveUserConversations();
      this.syncView();
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  downloadSharedFile(file: SharedFile) {
    if (!file.dataUrl) {
      alert(`Tệp mẫu "${file.name}" chưa có dữ liệu tải về.`);
      return;
    }
    const link = document.createElement('a');
    link.href = file.dataUrl;
    link.download = file.name;
    link.click();
  }

  toggleMuteChat() {
    if (!this.activeChat) return;
    this.activeChat.isMuted = !this.activeChat.isMuted;
    this.saveUserConversations();
    this.showToast(this.activeChat.isMuted ? 'Đã tắt thông báo hội thoại.' : 'Đã bật thông báo hội thoại.');
  }

  togglePinChat() {
    if (!this.activeChat) return;
    this.activeChat.isPinned = !this.activeChat.isPinned;
    this.saveUserConversations();
    this.showToast(this.activeChat.isPinned ? 'Đã ghim hội thoại lên đầu.' : 'Đã bỏ ghim hội thoại.');
  }

  openCreateGroupModal() {
    if (!this.activeChat) return;
    this.groupNameInput = `Nhóm ${this.activeChat.name}`;
    this.selectedGroupMembers = [this.activeChat.name];
    this.showCreateGroupModal = true;
  }

  closeCreateGroupModal() {
    this.showCreateGroupModal = false;
  }

  toggleGroupMember(name: string) {
    const idx = this.selectedGroupMembers.indexOf(name);
    if (idx === -1) {
      this.selectedGroupMembers.push(name);
    } else {
      this.selectedGroupMembers.splice(idx, 1);
    }
  }

  createGroupChat() {
    const name = this.groupNameInput.trim();
    if (!name || this.selectedGroupMembers.length === 0) return;

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const groupChat: Conversation = {
      id: Date.now(),
      name,
      avatar: '/avatars/avatar-purple.svg',
      online: true,
      statusText: `${this.selectedGroupMembers.length + 1} thành viên`,
      unreadCount: 0,
      isGroup: true,
      members: [...this.selectedGroupMembers],
      gender: 'Khác',
      dob: '',
      phone: '',
      email: '',
      bio: `Nhóm gồm: ${this.selectedGroupMembers.join(', ')}`,
      sharedImages: [],
      sharedFiles: [],
      messages: [
        {
          id: Date.now(),
          sender: 'me',
          text: `Đã tạo nhóm "${name}" với ${this.selectedGroupMembers.join(', ')}.`,
          time: currentTime,
          status: 'read'
        }
      ]
    };

    this.conversations.unshift(groupChat);
    this.saveUserConversations();
    this.showCreateGroupModal = false;
    this.activeTab = 'messages';
    this.selectChat(groupChat);
  }

  clearChatHistory() {
    if (!this.activeChat) return;
    if (!confirm(`Xóa toàn bộ lịch sử trò chuyện với "${this.activeChat.name}"?`)) return;

    this.activeChat.messages = [];
    this.activeChat.sharedImages = [];
    this.activeChat.sharedFiles = [];
    this.saveUserConversations();
  }

  toggleBlockChat() {
    if (!this.activeChat) return;
    this.activeChat.isBlocked = !this.activeChat.isBlocked;
    this.showEmojiPicker = false;
    this.saveUserConversations();
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  // Quản lý Modal My Profile
  openProfileModal() {
    this.editFormData = { ...this.currentUser };
    this.isEditingProfile = false;
    this.profileSaveSuccess = false;
    this.showProfileModal = true;
  }

  closeProfileModal() {
    this.showProfileModal = false;
    this.isEditingProfile = false;
    this.profileSaveSuccess = false;
  }

  startEditProfile() {
    this.editFormData = { ...this.currentUser };
    this.isEditingProfile = true;
    this.profileSaveSuccess = false;
  }

  cancelEditProfile() {
    this.editFormData = { ...this.currentUser };
    this.isEditingProfile = false;
  }

  selectPresetAvatar(url: string) {
    this.editFormData.avatar = url;
  }

  onAvatarFileChange(event: any) {
    const file = event.target.files && event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e: any) => {
        this.editFormData.avatar = e.target.result;
        this.syncView();
      };
      reader.readAsDataURL(file);
    }
  }

  saveProfile() {
    if (!this.editFormData.displayName.trim()) {
      this.showToast('Tên hiển thị không được để trống!');
      return;
    }

    const applyLocalSave = () => {
      this.currentUser = { ...this.editFormData };
      this.authService.updateUserProfile({
        username: this.currentUser.username,
        fullName: this.currentUser.displayName,
        email: this.currentUser.email,
        phone: this.currentUser.phone,
        gender: this.currentUser.gender,
        dob: this.currentUser.dob,
        bio: this.currentUser.bio,
        avatar: this.currentUser.avatar
      });

      this.isEditingProfile = false;
      this.isSavingProfile = false;
      this.profileSaveSuccess = true;
      this.showToast('Đã cập nhật hồ sơ thành công!');
      this.syncView();

      setTimeout(() => {
        this.profileSaveSuccess = false;
        this.syncView();
      }, 3000);
    };

    if (this.authService.getToken()) {
      this.isSavingProfile = true;
      this.syncView();
      this.chatService.updateMyProfile({
        fullName: this.editFormData.displayName.trim(),
        email: this.editFormData.email?.trim() || '',
        phone: this.editFormData.phone?.trim() || '',
        gender: this.editFormData.gender || 'Khác',
        dob: this.editFormData.dob ? this.editFormData.dob : null,
        bio: this.editFormData.bio?.trim() || '',
        avatarUrl: this.editFormData.avatar || '/avatars/default-avatar.svg'
      }).subscribe({
        next: updated => {
          this.editFormData.displayName = updated.fullName || this.editFormData.displayName;
          this.editFormData.email = updated.email || '';
          this.editFormData.phone = updated.phone || '';
          this.editFormData.gender = (updated.gender as 'Nam' | 'Nữ' | 'Khác') || 'Khác';
          this.editFormData.dob = updated.dob || '';
          this.editFormData.bio = updated.bio || '';
          this.editFormData.avatar = updated.avatarUrl || '/avatars/default-avatar.svg';
          applyLocalSave();
        },
        error: err => {
          this.isSavingProfile = false;
          this.showToast(err?.error?.message || 'Cập nhật hồ sơ thất bại!');
        }
      });
      return;
    }

    applyLocalSave();
  }

  // Đăng xuất
  onLogout() {
    this.authService.logout();
    this.router.navigate(['/login']);
  }

  private scrollToBottom(): void {
    try {
      if (this.chatScrollContainer) {
        this.chatScrollContainer.nativeElement.scrollTop = this.chatScrollContainer.nativeElement.scrollHeight;
      }
    } catch (err) {
      console.error('Scroll error:', err);
    }
  }
}
