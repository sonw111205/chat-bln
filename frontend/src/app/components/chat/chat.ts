import { Component, OnInit, OnDestroy, ElementRef, ViewChild, AfterViewChecked, ChangeDetectorRef, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.service';
import { WebSocketService } from '../../services/websocket.service';
import {
  DeleteMessagesResponse,
  FriendshipEventDto,
  GroupInvitePreviewResponse,
  GroupJoinRequestDto,
  GroupMemberDto,
  GroupVisibilityType,
  MessageDeleteMode,
  MessageDto,
  PresenceEvent,
  PresenceStatusType,
  UserSearchResponse
} from '../../models/chat.models';
// @ts-ignore
import { Picker } from 'emoji-mart';
// @ts-ignore
import emojiData from '@emoji-mart/data/sets/15/apple.json';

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
  videoUrl?: string;
  linkUrl?: string;
  linkHost?: string;
  file?: SharedFile;
}

export interface SharedMediaItem {
  url: string;
  kind: 'IMAGE' | 'VIDEO';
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
  presenceStatus?: PresenceStatusType | string;
  statusText?: string;
  unreadCount: number;
  isMuted?: boolean;
  isPinned?: boolean;
  isBlocked?: boolean;
  isGroup?: boolean;
  groupVisibility?: GroupVisibilityType | string;
  inviteCode?: string;
  pendingJoinRequestCount?: number;
  pendingJoinRequests?: GroupJoinRequestDto[];
  currentUserRole?: string;
  memberCount?: number;
  groupMembers?: GroupMemberDto[];
  isFriend?: boolean;
  friendshipStatus?: string | null;
  members?: string[];
  gender: 'Nam' | 'Nữ' | 'Khác';
  dob: string;
  phone: string;
  email: string;
  bio: string;
  sharedImages: string[];
  sharedMedia?: SharedMediaItem[];
  sharedFiles: SharedFile[];
  messages: Message[];
}

export interface Contact {
  id: number;
  name: string;
  avatar: string;
  phone: string;
  online: boolean;
  presenceStatus?: PresenceStatusType | string;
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
  presenceStatus?: PresenceStatusType;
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
  @ViewChild('composerInput') private composerInput?: ElementRef<HTMLInputElement>;
  @ViewChild('emojiMartHost') private emojiMartHost?: ElementRef<HTMLElement>;

  // Quản lý trạng thái Profile Modal
  showProfileModal: boolean = false;
  isEditingProfile: boolean = false;
  profileSaveSuccess: boolean = false;

  // Tìm kiếm trong cuộc hội thoại, Emoji Mart chuẩn quốc tế, Menu Ảnh/Video & Lightbox
  showInChatSearch: boolean = false;
  inChatSearchTerm: string = '';
  showEmojiPicker: boolean = false;
  showMediaMenu: boolean = false;
  isUploadingMedia: boolean = false;
  lightboxMedia: SharedMediaItem | null = null;
  showComposeModal: boolean = false;
  showCreateGroupModal: boolean = false;
  groupNameInput: string = '';
  groupVisibilityInput: GroupVisibilityType = 'PUBLIC';
  selectedGroupMembers: string[] = [];
  selectedGroupMemberIds: number[] = [];
  isCreatingGroup: boolean = false;

  // Tham gia nhóm qua link / mã mời & phê duyệt yêu cầu vào nhóm riêng
  showJoinGroupModal: boolean = false;
  joinInviteInput: string = '';
  joinInvitePreview: GroupInvitePreviewResponse | null = null;
  isLoadingJoinPreview: boolean = false;
  isSubmittingJoinGroup: boolean = false;
  joinGroupFeedback: string = '';
  joinGroupIsError: boolean = false;
  isUpdatingGroupSettings: boolean = false;

  // Chế độ chọn xóa 1 hoặc nhiều tin nhắn (FOR_ME / FOR_EVERYONE)
  isMessageSelectionMode: boolean = false;
  selectedMessageIds: Set<number> = new Set<number>();
  pendingDeleteMessageIds: number[] = [];
  showDeleteMessagesModal: boolean = false;
  isDeletingMessages: boolean = false;

  // Gửi lời mời kết bạn & xác nhận kết bạn
  showAddFriendModal: boolean = false;
  friendSearchKeyword: string = '';
  friendSearchResults: UserSearchResponse[] = [];
  friendSearchLoading: boolean = false;
  hasSearchedFriends: boolean = false;
  friendActionMessage: string = '';
  friendActionIsError: boolean = false;
  receivedRequests: Array<{
    friendshipId: number;
    userId: number;
    username: string;
    fullName: string;
    avatar: string;
  }> = [];
  sentRequests: Array<{
    friendshipId: number;
    userId: number;
    username: string;
    fullName: string;
    avatar: string;
  }> = [];
  isUploadingAvatar: boolean = false;

  // Bật/tắt Cột 4 (tự ẩn ở màn hình < 1200px để không bóp khung chat)
  showFriendDetails: boolean = typeof window !== 'undefined' ? window.innerWidth >= 1200 : true;

  // Chế độ điều hướng trên Mobile (< 768px): 'list' (Danh sách + Tab Bar) | 'chat' (Chi tiết chat full-screen)
  mobileView: 'list' | 'chat' = 'list';

  // Giao diện Sáng / Tối (Apple HIG / Material 3 Appearance)
  isDarkMode: boolean = false;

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
    avatar: '/avatars/default-avatar.svg',
    presenceStatus: 'ONLINE'
  };

  readonly presenceOptions: Array<{ value: PresenceStatusType; label: string; dotClass: string }> = [
    { value: 'ONLINE', label: 'Trực tuyến (Online)', dotClass: 'online' },
    { value: 'IDLE', label: 'Tạm vắng (Idle)', dotClass: 'idle' },
    { value: 'SLEEP', label: 'Chế độ ngủ (Sleep)', dotClass: 'sleep' },
    { value: 'DND', label: 'Không làm phiền (DND)', dotClass: 'dnd' },
    { value: 'OFFLINE', label: 'Ẩn trạng thái (Offline)', dotClass: 'offline' }
  ];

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
    private route: ActivatedRoute,
    private authService: AuthService,
    private chatService: ChatService,
    private wsService: WebSocketService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit() {
    const routeInviteCode =
      this.route.snapshot.paramMap.get('inviteCode') ||
      this.route.snapshot.queryParamMap.get('join') ||
      (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('chat_bln_pending_join_code') || '' : '');

    const authUser = this.authService.getCurrentUser();
    if (!authUser) {
      if (routeInviteCode) {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('chat_bln_pending_join_code', routeInviteCode);
        }
        this.router.navigate(['/login'], { queryParams: { join: routeInviteCode } });
      } else {
        this.router.navigate(['/login']);
      }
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

    this.initTheme();
    this.loadUserConversations(authUser.username);
    this.loadUserContacts(authUser.username);
    this.loadReceivedFriendRequests();

    if (this.authService.getToken()) {
      this.loadMyProfileFromServer();
      this.wsService.subscribe(`/topic/users/${this.currentUser.username}`, (dto: MessageDto) => {
        this.handleIncomingRealtimeMessage(dto);
      });
      this.wsService.subscribe(`/topic/users/${this.currentUser.username}/deletions`, (ev: DeleteMessagesResponse) => {
        this.handleMessageDeletionEvent(ev);
      });
      this.wsService.subscribe(`/topic/friendships/${this.currentUser.username}`, (ev: FriendshipEventDto) => {
        this.handleFriendshipEvent(ev);
      });
      this.wsService.subscribe('/topic/presence', (ev: PresenceEvent) => {
        this.handlePresenceEvent(ev);
      });
      this.wsService.connect();
      if (routeInviteCode) {
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.removeItem('chat_bln_pending_join_code');
        }
        this.router.navigate(['/chat'], { replaceUrl: true });
        this.openJoinGroupModalWithCode(routeInviteCode);
      }
    } else if (this.conversations.length > 0 && (typeof window === 'undefined' || window.innerWidth >= 768)) {
      this.selectChat(this.conversations[0], false);
    }
  }

  @HostListener('window:resize')
  onWindowResize(): void {
    if (typeof window !== 'undefined' && window.innerWidth < 768 && !this.activeChat) {
      this.mobileView = 'list';
    }
  }

  private initTheme(): void {
    if (typeof window === 'undefined') return;
    const saved = localStorage.getItem('chat_bln_theme');
    if (saved === 'dark' || saved === 'light') {
      this.isDarkMode = saved === 'dark';
      document.documentElement.setAttribute('data-theme', saved);
    } else {
      this.isDarkMode = window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
    }
  }

  toggleTheme(): void {
    this.isDarkMode = !this.isDarkMode;
    const next = this.isDarkMode ? 'dark' : 'light';
    if (typeof document !== 'undefined') {
      document.documentElement.setAttribute('data-theme', next);
    }
    localStorage.setItem('chat_bln_theme', next);
    if (this.showEmojiPicker) {
      setTimeout(() => this.mountEmojiMartPicker(), 0);
    }
    this.syncView();
  }

  switchPrimaryTab(tab: 'messages' | 'contacts'): void {
    this.activeTab = tab;
    this.mobileView = 'list';
  }

  backToMobileList(): void {
    this.mobileView = 'list';
    if (typeof window !== 'undefined' && window.innerWidth < 1200) {
      this.showFriendDetails = false;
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

  formatPresenceStatus(isOnline?: boolean, lastSeen?: string, presenceStatus?: string): string {
    if (isOnline) {
      const normalized = this.normalizePresenceStatus(presenceStatus);
      if (normalized === 'IDLE') return 'Tạm vắng (Idle)';
      if (normalized === 'SLEEP') return 'Chế độ ngủ (Sleep)';
      if (normalized === 'DND') return 'Không làm phiền (DND)';
      if (normalized !== 'OFFLINE') return 'Trực tuyến';
    }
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

  normalizePresenceStatus(raw?: string): PresenceStatusType {
    const clean = (raw || '').trim().toUpperCase();
    if (clean === 'IDLE' || clean === 'AWAY') return 'IDLE';
    if (clean === 'SLEEP') return 'SLEEP';
    if (clean === 'DND' || clean === 'BUSY') return 'DND';
    if (clean === 'OFFLINE' || clean === 'INVISIBLE') return 'OFFLINE';
    return 'ONLINE';
  }

  presenceDotClass(isOnline?: boolean, presenceStatus?: string): string {
    if (!isOnline) return 'offline';
    const mode = this.normalizePresenceStatus(presenceStatus);
    return mode.toLowerCase();
  }

  myPresenceDotClass(): string {
    return this.normalizePresenceStatus(this.currentUser.presenceStatus).toLowerCase();
  }

  myPresenceLabel(): string {
    const mode = this.normalizePresenceStatus(this.currentUser.presenceStatus);
    return this.presenceOptions.find(o => o.value === mode)?.label || 'Trực tuyến (Online)';
  }

  changeMyPresence(mode: PresenceStatusType): void {
    const prev = this.currentUser.presenceStatus || 'ONLINE';
    this.currentUser.presenceStatus = mode;
    this.editFormData.presenceStatus = mode;
    this.syncView();

    if (!this.authService.getToken()) {
      this.showToast(`Đã đổi trạng thái sang ${this.myPresenceLabel()}.`);
      return;
    }

    this.chatService.updateMyPresence(mode).subscribe({
      next: updated => {
        const nextMode = this.normalizePresenceStatus(updated.presenceStatus || mode);
        this.currentUser.presenceStatus = nextMode;
        this.editFormData.presenceStatus = nextMode;
        this.showToast(`Đã đổi trạng thái sang ${this.myPresenceLabel()}.`);
        this.syncView();
      },
      error: err => {
        this.currentUser.presenceStatus = prev;
        this.editFormData.presenceStatus = prev;
        this.showToast(err?.error?.message || 'Không thể cập nhật trạng thái hoạt động.');
        this.syncView();
      }
    });
  }

  resolveAvatarUrl(url?: string): string {
    if (!url) return '/avatars/default-avatar.svg';
    return this.chatService.resolveAssetUrl(url) || '/avatars/default-avatar.svg';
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
          avatar: profile.avatarUrl || '/avatars/default-avatar.svg',
          presenceStatus: this.normalizePresenceStatus(profile.presenceStatus)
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
    const statusText = this.formatPresenceStatus(ev.isOnline, ev.lastSeen, ev.presenceStatus);
    let changed = false;

    if (
      ev.userId === this.currentUser.id ||
      (ev.username && ev.username.toLowerCase() === this.currentUser.username.toLowerCase())
    ) {
      if (ev.isOnline && ev.presenceStatus) {
        const nextSelf = this.normalizePresenceStatus(ev.presenceStatus);
        if (this.currentUser.presenceStatus !== nextSelf) {
          this.currentUser.presenceStatus = nextSelf;
          changed = true;
        }
      }
    }

    for (const conv of this.conversations) {
      if (!conv.isGroup && conv.targetUserId === ev.userId) {
        conv.online = !!ev.isOnline;
        conv.presenceStatus = ev.presenceStatus || (ev.isOnline ? 'ONLINE' : 'OFFLINE');
        conv.statusText = statusText;
        changed = true;
      } else if (conv.isGroup && conv.groupMembers?.length) {
        for (const m of conv.groupMembers) {
          if (m.id === ev.userId) {
            m.isOnline = !!ev.isOnline;
            m.presenceStatus = ev.presenceStatus || (ev.isOnline ? 'ONLINE' : 'OFFLINE');
            m.lastSeen = ev.lastSeen || m.lastSeen;
            changed = true;
          }
        }
      }
    }

    for (const contact of this.contacts) {
      if (contact.id === ev.userId) {
        contact.online = !!ev.isOnline;
        contact.presenceStatus = ev.presenceStatus || (ev.isOnline ? 'ONLINE' : 'OFFLINE');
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
    this.syncConversationSharedAssets(conv);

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
    const now = new Date();
    const sameDay =
      d.getFullYear() === now.getFullYear() &&
      d.getMonth() === now.getMonth() &&
      d.getDate() === now.getDate();
    const hm = d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    if (sameDay) {
      return hm;
    }
    const dd = String(d.getDate()).padStart(2, '0');
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    return `${dd}/${mm} ${hm}`;
  }

  private extractLinkInfo(text?: string): { url: string; label: string } | null {
    if (!text) return null;
    const mdMatch = text.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/i);
    if (mdMatch) {
      return { url: mdMatch[2], label: mdMatch[1].trim() || this.getHostname(mdMatch[2]) };
    }
    const rawMatch = text.match(/https?:\/\/[^\s<>"']+/i);
    if (rawMatch) {
      return { url: rawMatch[0], label: this.getHostname(rawMatch[0]) };
    }
    return null;
  }

  private getHostname(url?: string | null): string {
    if (!url) return '';
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  }

  parseMessageSegments(text?: string): Array<{ isLink: boolean; content: string; href?: string }> {
    if (!text) return [];
    const regex = /(\[[^\]]+\]\(https?:\/\/[^\s)]+\)|https?:\/\/[^\s<>"']+)/gi;
    const parts = text.split(regex);
    return parts
      .filter(p => p.length > 0)
      .map(part => {
        const md = part.match(/^\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)$/i);
        if (md) {
          return { isLink: true, content: md[1], href: md[2] };
        }
        if (/^https?:\/\/[^\s<>"']+$/i.test(part)) {
          return { isLink: true, content: part, href: part };
        }
        return { isLink: false, content: part };
      });
  }

  private syncConversationSharedAssets(conv: Conversation): void {
    const media: SharedMediaItem[] = [];
    const images: string[] = [];
    const files: SharedFile[] = [];

    for (let i = conv.messages.length - 1; i >= 0; i--) {
      const m = conv.messages[i];
      if (m.imageUrl) {
        images.push(m.imageUrl);
        media.push({ url: m.imageUrl, kind: 'IMAGE' });
      } else if (m.videoUrl) {
        media.push({ url: m.videoUrl, kind: 'VIDEO' });
      } else if (m.file) {
        files.push(m.file);
      }
    }

    conv.sharedImages = images;
    conv.sharedMedia = media;
    conv.sharedFiles = files;
  }

  private mapBackendMessage(dto: MessageDto): Message {
    const isMe = dto.sender?.username?.toLowerCase() === this.currentUser.username.toLowerCase();
    const attType = (dto.attachmentType || '').toUpperCase();
    const resolvedUrl = dto.attachmentUrl ? this.chatService.resolveAssetUrl(dto.attachmentUrl) : undefined;
    const linkInfo = this.extractLinkInfo(dto.content);
    const detectedLink = attType === 'LINK' && dto.attachmentUrl
      ? dto.attachmentUrl
      : linkInfo?.url;
    const detectedLabel = linkInfo?.label || dto.attachmentName || (detectedLink ? this.getHostname(detectedLink) : undefined);

    const msg: Message = {
      id: dto.id,
      sender: isMe ? 'me' : 'other',
      senderName: dto.sender?.fullName || dto.sender?.username || '',
      senderUsername: dto.sender?.username || '',
      senderAvatar: this.resolveAvatarUrl(dto.sender?.avatarUrl),
      text: dto.content,
      time: this.formatBackendTime(dto.createdAt),
      status: 'read'
    };

    if (attType === 'IMAGE' && resolvedUrl) {
      msg.imageUrl = resolvedUrl;
    } else if (attType === 'VIDEO' && resolvedUrl) {
      msg.videoUrl = resolvedUrl;
    } else if (attType === 'FILE' && resolvedUrl) {
      msg.file = {
        name: dto.attachmentName || 'Tệp đính kèm',
        size: dto.attachmentSize || '',
        type: 'file',
        date: dto.createdAt ? new Date(dto.createdAt).toLocaleDateString('vi-VN') : '',
        dataUrl: resolvedUrl
      };
    }

    if (detectedLink) {
      msg.linkUrl = detectedLink;
      msg.linkHost = detectedLabel;
    }

    return msg;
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
              avatar: this.resolveAvatarUrl(item.avatarUrl),
              online: !!item.isOnline,
              presenceStatus: item.presenceStatus || (item.isOnline ? 'ONLINE' : 'OFFLINE'),
              statusText: item.type === 'GROUP'
                ? `${item.memberCount || item.members?.length || existing?.groupMembers?.length || 1} thành viên`
                : this.formatPresenceStatus(item.isOnline, item.lastSeen, item.presenceStatus),
              unreadCount: existing?.unreadCount || 0,
              isPinned: existing?.isMuted ? existing.isPinned : existing?.isPinned,
              isMuted: existing?.isMuted,
              isBlocked: existing?.isBlocked,
              isGroup: item.type === 'GROUP',
              groupVisibility: item.groupVisibility || existing?.groupVisibility || (item.type === 'GROUP' ? 'PUBLIC' : undefined),
              inviteCode: item.inviteCode || existing?.inviteCode,
              pendingJoinRequestCount: item.pendingJoinRequestCount ?? existing?.pendingJoinRequestCount ?? 0,
              pendingJoinRequests: existing?.pendingJoinRequests || [],
              currentUserRole: item.currentUserRole || existing?.currentUserRole,
              memberCount: item.memberCount ?? item.members?.length ?? existing?.memberCount,
              groupMembers: item.members || existing?.groupMembers || [],
              isFriend: item.type === 'PRIVATE' ? (item.isFriend ?? true) : undefined,
              friendshipStatus: item.friendshipStatus ?? null,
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
              if (sameActive.isGroup && this.canModerateActiveGroup(sameActive)) {
                this.loadPendingJoinRequestsForGroup(sameActive);
              }
            }
          } else if (autoSelectFirst && this.conversations.length > 0 && !this.activeChat) {
            const isDesktop = typeof window === 'undefined' || window.innerWidth >= 768;
            if (isDesktop) {
              this.selectChat(this.conversations[0], false);
            }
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
    if (this.authService.getToken()) return [];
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
            avatar: this.resolveAvatarUrl(f.avatarUrl),
            phone: '',
            online: f.isOnline,
            presenceStatus: f.presenceStatus || (f.isOnline ? 'ONLINE' : 'OFFLINE'),
            department: `@${f.username}`
          }));
          this.enrichConversationUsernames();
          this.syncView();
        },
        error: () => {}
      });

      this.chatService.getReceivedFriendRequests().subscribe({
        next: reqs => {
          this.receivedRequests = reqs.map(r => ({
            friendshipId: r.id,
            userId: r.requesterId,
            username: r.requesterUsername || `user_${r.requesterId}`,
            fullName: r.requesterFullName || r.requesterUsername || `Người dùng #${r.requesterId}`,
            avatar: this.resolveAvatarUrl(r.requesterAvatarUrl)
          }));
          this.syncView();
        },
        error: () => {}
      });

      this.chatService.getSentFriendRequests().subscribe({
        next: reqs => {
          this.sentRequests = reqs.map(r => ({
            friendshipId: r.id,
            userId: r.addresseeId,
            username: r.addresseeUsername || `user_${r.addresseeId}`,
            fullName: r.addresseeFullName || r.addresseeUsername || `Người nhận #${r.addresseeId}`,
            avatar: this.resolveAvatarUrl(r.addresseeAvatarUrl)
          }));
          this.syncView();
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
    this.friendActionIsError = false;
    this.hasSearchedFriends = false;
    this.friendSearchLoading = false;
    this.showAddFriendModal = true;
  }

  closeAddFriendModal(): void {
    this.showAddFriendModal = false;
  }

  searchUsersForFriend(): void {
    const keyword = this.friendSearchKeyword.trim().replace(/^@+/, '');
    if (!keyword) {
      this.friendSearchResults = [];
      this.hasSearchedFriends = false;
      this.friendSearchLoading = false;
      this.syncView();
      return;
    }

    this.hasSearchedFriends = true;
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
        (
          (u.fullName || '').toLowerCase().includes(keyword.toLowerCase()) ||
          u.username.toLowerCase().includes(keyword.toLowerCase())
        )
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
    this.friendActionIsError = false;
    const token = this.authService.getToken();

    if (token) {
      this.chatService.sendFriendRequest(user.id).subscribe({
        next: () => {
          user.friendshipStatus = 'PENDING';
          this.friendActionIsError = false;
          this.friendActionMessage = `Đã gửi lời mời kết bạn tới ${user.fullName || user.username}!`;
          this.loadReceivedFriendRequests();
          this.syncView();
        },
        error: err => {
          this.friendActionIsError = true;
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

  cancelSentFriendRequestItem(req: { friendshipId: number; userId: number; username: string; fullName: string; avatar: string }): void {
    if (!this.authService.getToken()) return;
    this.chatService.cancelSentFriendRequest(req.friendshipId).subscribe({
      next: () => {
        this.sentRequests = this.sentRequests.filter(r => r.friendshipId !== req.friendshipId);
        for (const u of this.friendSearchResults) {
          if (u.id === req.userId) {
            u.friendshipStatus = undefined;
          }
        }
        for (const conv of this.conversations) {
          if (!conv.isGroup && conv.targetUserId === req.userId) {
            conv.friendshipStatus = null;
          }
        }
        this.showToast(`Đã thu hồi lời mời kết bạn tới ${req.fullName}.`);
        this.syncView();
      },
      error: err => {
        this.showToast(err?.error?.message || 'Không thể thu hồi lời mời kết bạn.');
        this.syncView();
      }
    });
  }

  getSentFriendshipIdForUser(userId: number): number | null {
    const found = this.sentRequests.find(r => r.userId === userId);
    return found ? found.friendshipId : null;
  }

  cancelSentRequestFromSearch(user: UserSearchResponse): void {
    const found = this.sentRequests.find(r => r.userId === user.id);
    if (!found) return;
    this.cancelSentFriendRequestItem(found);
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

  selectChat(chat: Conversation, pushMobile: boolean = true) {
    this.activeChat = chat;
    chat.unreadCount = 0;
    this.showEmojiPicker = false;
    this.showMediaMenu = false;
    this.showInChatSearch = false;
    this.inChatSearchTerm = '';
    this.exitMessageSelectionMode();
    this.shouldScrollToBottom = true;
    if (pushMobile) {
      this.mobileView = 'chat';
    }

    if (this.authService.getToken()) {
      this.subscribeConversationTopic(chat);
      if (chat.isGroup) {
        this.loadGroupMembers(chat);
        if (this.canModerateActiveGroup(chat)) {
          this.loadPendingJoinRequestsForGroup(chat);
        }
      }
      this.chatService.getMessages(chat.id).subscribe({
        next: res => {
          chat.messages = (res.messages || []).map(m => this.mapBackendMessage(m));
          this.syncConversationSharedAssets(chat);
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
    if (!text || !this.activeChat || this.activeChat.isBlocked || this.isUnfriendedPrivateChat(this.activeChat)) return;

    if (this.authService.getToken()) {
      const targetChat = this.activeChat;
      const linkInfo = this.extractLinkInfo(text);
      const attachment = linkInfo
        ? {
            attachmentUrl: linkInfo.url,
            attachmentType: 'LINK',
            attachmentName: linkInfo.label
          }
        : undefined;

      this.newMessageText = '';
      this.showEmojiPicker = false;
      this.showMediaMenu = false;
      this.syncView();
      this.chatService.sendMessage(targetChat.id, text, attachment).subscribe({
        next: dto => {
          targetChat.messages = targetChat.messages.filter(m => m.id > 0);
          if (!targetChat.messages.some(m => m.id === dto.id)) {
            targetChat.messages.push(this.mapBackendMessage(dto));
          }
          this.syncConversationSharedAssets(targetChat);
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
          this.showToast(err?.error?.message || 'Gửi tin nhắn thất bại.');
        }
      });
      return;
    }

    const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    const localLink = this.extractLinkInfo(text);
    const newMsg: Message = {
      id: Date.now(),
      sender: 'me',
      text: text,
      time: currentTime,
      status: 'read',
      linkUrl: localLink?.url,
      linkHost: localLink?.label
    };

    this.activeChat.messages.push(newMsg);
    this.newMessageText = '';
    this.showEmojiPicker = false;
    this.showMediaMenu = false;
    this.shouldScrollToBottom = true;
    this.saveUserConversations();
  }

  startNewMessage() {
    this.showComposeModal = true;
  }

  closeComposeModal() {
    this.showComposeModal = false;
  }

  openCreateGroupFromCompose() {
    this.showComposeModal = false;
    this.groupNameInput = '';
    this.groupVisibilityInput = 'PUBLIC';
    this.selectedGroupMembers = [];
    this.selectedGroupMemberIds = [];
    this.showCreateGroupModal = true;
  }

  openJoinGroupFromCompose() {
    this.showComposeModal = false;
    this.openJoinGroupModalWithCode('');
  }

  openAddFriendFromCompose() {
    this.showComposeModal = false;
    this.openAddFriendModal();
  }

  selectContactFromCompose(contact: Contact) {
    this.showComposeModal = false;
    this.selectContact(contact);
  }

  toggleInChatSearch() {
    this.showInChatSearch = !this.showInChatSearch;
    if (!this.showInChatSearch) {
      this.inChatSearchTerm = '';
    } else {
      setTimeout(() => this.inChatSearchInput?.nativeElement.focus(), 0);
    }
  }

  private mountEmojiMartPicker(): void {
    const host = this.emojiMartHost?.nativeElement;
    if (!host) return;
    host.innerHTML = '';
    const picker = new Picker({
      data: emojiData,
      set: 'apple',
      theme: this.isDarkMode ? 'dark' : 'light',
      previewPosition: 'none',
      skinTonePosition: 'search',
      locale: 'en',
      onEmojiSelect: (emoji: any) => {
        if (emoji?.native) {
          this.insertEmoji(emoji.native);
          this.syncView();
        }
      }
    });
    host.appendChild(picker as unknown as Node);
  }

  toggleEmojiPicker() {
    if (this.activeChat?.isBlocked) return;
    this.showMediaMenu = false;
    this.showEmojiPicker = !this.showEmojiPicker;
    if (this.showEmojiPicker) {
      this.syncView();
      setTimeout(() => this.mountEmojiMartPicker(), 0);
    }
  }

  insertEmoji(emoji: string) {
    const inputEl = this.composerInput?.nativeElement;
    if (inputEl && typeof inputEl.selectionStart === 'number') {
      const start = inputEl.selectionStart;
      const end = inputEl.selectionEnd ?? start;
      this.newMessageText =
        this.newMessageText.slice(0, start) + emoji + this.newMessageText.slice(end);
      setTimeout(() => {
        inputEl.focus();
        const nextPos = start + emoji.length;
        inputEl.setSelectionRange(nextPos, nextPos);
      }, 0);
    } else {
      this.newMessageText += emoji;
    }
  }

  toggleMediaMenu() {
    if (this.activeChat?.isBlocked || this.isUploadingMedia) return;
    this.showEmojiPicker = false;
    this.showMediaMenu = !this.showMediaMenu;
  }

  triggerImageUpload(input: HTMLInputElement) {
    this.showMediaMenu = false;
    input.click();
  }

  triggerVideoUpload(input: HTMLInputElement) {
    this.showMediaMenu = false;
    input.click();
  }

  onVideoSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.activeChat || this.activeChat.isBlocked) return;
    this.uploadAndSendAttachment(file);
    input.value = '';
  }

  openLightbox(url: string, kind: 'IMAGE' | 'VIDEO' = 'IMAGE') {
    this.lightboxMedia = { url, kind };
  }

  closeLightbox() {
    this.lightboxMedia = null;
  }

  onImageSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.activeChat || this.activeChat.isBlocked) return;
    this.uploadAndSendAttachment(file);
    input.value = '';
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.activeChat || this.activeChat.isBlocked) return;
    this.uploadAndSendAttachment(file);
    input.value = '';
  }

  private uploadAndSendAttachment(file: File): void {
    if (!this.activeChat) return;
    const targetChat = this.activeChat;

    if (file.size > 50 * 1024 * 1024) {
      this.showToast('Tệp vượt quá giới hạn 50MB!');
      return;
    }

    if (this.authService.getToken()) {
      this.isUploadingMedia = true;
      this.syncView();
      this.chatService.uploadFile(file).subscribe({
        next: uploaded => {
          const prefix = uploaded.kind === 'IMAGE'
            ? '[Hình ảnh]'
            : uploaded.kind === 'VIDEO'
              ? '[Video]'
              : '[Tệp]';
          const caption = this.newMessageText.trim();
          const content = caption ? `${caption}` : `${prefix} ${uploaded.fileName}`;
          this.newMessageText = '';

          this.chatService.sendMessage(targetChat.id, content, {
            attachmentUrl: uploaded.url,
            attachmentType: uploaded.kind,
            attachmentName: uploaded.fileName,
            attachmentSize: uploaded.fileSize
          }).subscribe({
            next: dto => {
              this.isUploadingMedia = false;
              targetChat.messages = targetChat.messages.filter(m => m.id > 0);
              if (!targetChat.messages.some(m => m.id === dto.id)) {
                targetChat.messages.push(this.mapBackendMessage(dto));
              }
              this.syncConversationSharedAssets(targetChat);
              this.shouldScrollToBottom = true;
              this.syncView();
            },
            error: err => {
              this.isUploadingMedia = false;
              this.showToast(err?.error?.message || 'Không thể gửi tệp đính kèm.');
            }
          });
        },
        error: err => {
          this.isUploadingMedia = false;
          this.showToast(err?.error?.message || 'Tải tệp lên máy chủ thất bại!');
        }
      });
      return;
    }

    // Fallback offline/localStorage
    const isVideo = file.type.startsWith('video/');
    const isImage = file.type.startsWith('image/');
    const sizeLabel = file.size >= 1024 * 1024
      ? `${(file.size / (1024 * 1024)).toFixed(1)} MB`
      : `${Math.max(1, Math.round(file.size / 1024))} KB`;
    const dateLabel = new Date().toLocaleDateString('vi-VN');

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string') return;
      const currentTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
      if (isImage) {
        targetChat.messages.push({
          id: Date.now(),
          sender: 'me',
          text: `[Hình ảnh] ${file.name}`,
          time: currentTime,
          status: 'read',
          imageUrl: reader.result
        });
      } else if (isVideo) {
        targetChat.messages.push({
          id: Date.now(),
          sender: 'me',
          text: `[Video] ${file.name}`,
          time: currentTime,
          status: 'read',
          videoUrl: reader.result
        });
      } else {
        targetChat.messages.push({
          id: Date.now(),
          sender: 'me',
          text: `[Tệp] ${file.name}`,
          time: currentTime,
          status: 'read',
          file: {
            name: file.name,
            size: sizeLabel,
            type: file.type || 'file',
            date: dateLabel,
            dataUrl: reader.result
          }
        });
      }
      this.syncConversationSharedAssets(targetChat);
      this.shouldScrollToBottom = true;
      this.saveUserConversations();
      this.syncView();
    };
    reader.readAsDataURL(file);
  }

  downloadSharedFile(file: SharedFile) {
    if (!file.dataUrl) {
      this.showToast(`Tệp "${file.name}" chưa có đường dẫn tải về.`);
      return;
    }
    const link = document.createElement('a');
    link.href = file.dataUrl;
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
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
    this.groupVisibilityInput = 'PUBLIC';
    if (this.activeChat && !this.activeChat.isGroup) {
      this.groupNameInput = `Nhóm ${this.activeChat.name}`;
      this.selectedGroupMembers = [this.activeChat.name];
      this.selectedGroupMemberIds = this.activeChat.targetUserId ? [this.activeChat.targetUserId] : [];
    } else {
      this.groupNameInput = '';
      this.selectedGroupMembers = [];
      this.selectedGroupMemberIds = [];
    }
    this.showCreateGroupModal = true;
  }

  closeCreateGroupModal() {
    this.showCreateGroupModal = false;
  }

  toggleGroupMemberSelection(contact: Contact) {
    const idIdx = this.selectedGroupMemberIds.indexOf(contact.id);
    if (idIdx === -1) {
      this.selectedGroupMemberIds.push(contact.id);
    } else {
      this.selectedGroupMemberIds.splice(idIdx, 1);
    }

    const nameIdx = this.selectedGroupMembers.indexOf(contact.name);
    if (nameIdx === -1) {
      this.selectedGroupMembers.push(contact.name);
    } else {
      this.selectedGroupMembers.splice(nameIdx, 1);
    }
  }

  createGroupChat() {
    const name = this.groupNameInput.trim();
    if (!name) return;

    if (this.authService.getToken()) {
      this.isCreatingGroup = true;
      this.syncView();
      this.chatService.createGroupConversation(name, this.selectedGroupMemberIds, this.groupVisibilityInput).subscribe({
        next: res => {
          this.isCreatingGroup = false;
          const groupConv: Conversation = {
            id: res.id,
            name: res.name || name,
            avatar: '/avatars/avatar-purple.svg',
            online: true,
            statusText: 'Nhóm trò chuyện',
            unreadCount: 0,
            isGroup: true,
            groupVisibility: (res.groupVisibility as GroupVisibilityType) || this.groupVisibilityInput,
            inviteCode: res.inviteCode,
            currentUserRole: 'ADMIN',
            pendingJoinRequestCount: 0,
            pendingJoinRequests: [],
            gender: 'Khác',
            dob: '',
            phone: '',
            email: '',
            bio: '',
            sharedImages: [],
            sharedFiles: [],
            messages: []
          };
          this.conversations.unshift(groupConv);
          this.subscribeConversationTopic(groupConv);
          this.showCreateGroupModal = false;
          this.activeTab = 'messages';
          this.selectChat(groupConv);
          this.loadGroupMembers(groupConv);
          const visLabel = groupConv.groupVisibility === 'PRIVATE' ? 'nhóm riêng tư' : 'nhóm công khai';
          this.chatService.sendMessage(res.id, `Đã tạo ${visLabel} "${name}".`).subscribe({
            next: dto => {
              if (!groupConv.messages.some(m => m.id === dto.id)) {
                groupConv.messages.push(this.mapBackendMessage(dto));
              }
              this.shouldScrollToBottom = true;
              this.syncView();
            },
            error: () => {}
          });
          this.showToast(`Đã tạo ${visLabel} "${name}"!`);
          this.syncView();
        },
        error: err => {
          this.isCreatingGroup = false;
          this.showToast(err?.error?.message || 'Không thể tạo nhóm trò chuyện.');
          this.syncView();
        }
      });
      return;
    }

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
    const targetChat = this.activeChat;
    if (!confirm(`Xóa cuộc trò chuyện và toàn bộ lịch sử tin nhắn với "${targetChat.name}"?`)) return;

    const removeFromLocalState = () => {
      this.wsService.unsubscribe(`/topic/conversations/${targetChat.id}`);
      this.conversations = this.conversations.filter(c => c.id !== targetChat.id);
      if (this.activeChat?.id === targetChat.id) {
        if (typeof window !== 'undefined' && window.innerWidth < 768) {
          this.activeChat = null;
          this.mobileView = 'list';
        } else {
          this.activeChat = this.conversations.length > 0 ? this.conversations[0] : null;
          if (this.activeChat) {
            this.selectChat(this.activeChat, false);
          }
        }
      }
      this.saveUserConversations();
      this.showToast(`Đã xóa cuộc trò chuyện "${targetChat.name}".`);
      this.syncView();
    };

    if (this.authService.getToken()) {
      this.chatService.deleteConversation(targetChat.id).subscribe({
        next: () => {
          removeFromLocalState();
        },
        error: err => {
          this.showToast(err?.error?.message || 'Không thể xóa cuộc trò chuyện lúc này.');
          this.syncView();
        }
      });
      return;
    }

    removeFromLocalState();
  }

  // ================= XÓA ĐƠN & CHỌN NHIỀU DÒNG TIN NHẮN =================

  get selectableRealMessages(): Message[] {
    if (!this.activeChat) return [];
    return this.visibleMessages.filter(m => m.id > 0);
  }

  get canDeletePendingForEveryone(): boolean {
    if (!this.activeChat || this.pendingDeleteMessageIds.length === 0) return false;
    if (!this.activeChat.isGroup) {
      return true;
    }
    if ((this.activeChat.currentUserRole || '').toUpperCase() === 'ADMIN') {
      return true;
    }
    const idSet = new Set(this.pendingDeleteMessageIds);
    const targets = this.activeChat.messages.filter(m => idSet.has(m.id));
    return targets.length > 0 && targets.every(m => m.sender === 'me');
  }

  toggleMessageSelectionMode(preselectId?: number): void {
    if (!this.activeChat) return;
    if (this.isMessageSelectionMode && preselectId === undefined) {
      this.exitMessageSelectionMode();
      return;
    }
    this.isMessageSelectionMode = true;
    if (preselectId !== undefined && preselectId > 0) {
      this.selectedMessageIds.add(preselectId);
    }
    this.syncView();
  }

  exitMessageSelectionMode(): void {
    this.isMessageSelectionMode = false;
    this.selectedMessageIds.clear();
  }

  isMessageSelected(messageId: number): boolean {
    return this.selectedMessageIds.has(messageId);
  }

  toggleMessageSelected(message: Message, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (message.id <= 0) return;
    if (this.selectedMessageIds.has(message.id)) {
      this.selectedMessageIds.delete(message.id);
    } else {
      this.selectedMessageIds.add(message.id);
    }
    this.syncView();
  }

  selectAllVisibleMessages(): void {
    const allIds = this.selectableRealMessages.map(m => m.id);
    if (allIds.length > 0 && allIds.every(id => this.selectedMessageIds.has(id))) {
      this.selectedMessageIds.clear();
    } else {
      allIds.forEach(id => this.selectedMessageIds.add(id));
    }
    this.syncView();
  }

  promptDeleteSingleMessage(message: Message, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!this.activeChat || message.id <= 0) return;
    this.pendingDeleteMessageIds = [message.id];
    this.showDeleteMessagesModal = true;
    this.syncView();
  }

  promptDeleteSelectedMessages(): void {
    if (!this.activeChat || this.selectedMessageIds.size === 0) return;
    this.pendingDeleteMessageIds = Array.from(this.selectedMessageIds);
    this.showDeleteMessagesModal = true;
    this.syncView();
  }

  closeDeleteMessagesModal(): void {
    if (this.isDeletingMessages) return;
    this.showDeleteMessagesModal = false;
    this.pendingDeleteMessageIds = [];
  }

  confirmDeleteMessages(mode: MessageDeleteMode): void {
    if (!this.activeChat || this.pendingDeleteMessageIds.length === 0 || this.isDeletingMessages) {
      return;
    }
    const targetChat = this.activeChat;
    const idsToDelete = [...this.pendingDeleteMessageIds];

    if (!this.authService.getToken()) {
      this.applyDeletedMessageIdsLocally(targetChat.id, idsToDelete);
      this.showDeleteMessagesModal = false;
      this.pendingDeleteMessageIds = [];
      this.exitMessageSelectionMode();
      this.showToast(`Đã xóa ${idsToDelete.length} tin nhắn.`);
      this.syncView();
      return;
    }

    this.isDeletingMessages = true;
    this.chatService.deleteMessages(targetChat.id, idsToDelete, mode).subscribe({
      next: res => {
        this.isDeletingMessages = false;
        this.handleMessageDeletionEvent(res);
        this.showDeleteMessagesModal = false;
        this.pendingDeleteMessageIds = [];
        this.exitMessageSelectionMode();
        this.showToast(
          mode === 'FOR_EVERYONE'
            ? `Đã thu hồi ${idsToDelete.length} tin nhắn với mọi người.`
            : `Đã xóa ${idsToDelete.length} tin nhắn ở phía bạn.`
        );
        this.syncView();
      },
      error: err => {
        this.isDeletingMessages = false;
        this.showToast(err?.error?.message || 'Không thể xóa tin nhắn đã chọn.');
        this.syncView();
      }
    });
  }

  private handleMessageDeletionEvent(ev: DeleteMessagesResponse): void {
    if (!ev || !ev.conversationId || !Array.isArray(ev.deletedIds)) return;
    this.applyDeletedMessageIdsLocally(
      ev.conversationId,
      ev.deletedIds,
      ev.lastMessage,
      ev.lastMessageSenderName,
      ev.lastMessageSenderUsername,
      ev.lastMessageTime
    );
    this.syncView();
  }

  private applyDeletedMessageIdsLocally(
    conversationId: number,
    deletedIds: number[],
    lastMessage?: string,
    lastSenderName?: string,
    lastSenderUsername?: string,
    lastTime?: string
  ): void {
    const conv = this.conversations.find(c => c.id === conversationId);
    if (!conv) return;

    const idSet = new Set(deletedIds);
    conv.messages = conv.messages.filter(m => !idSet.has(m.id));
    deletedIds.forEach(id => this.selectedMessageIds.delete(id));

    if (conv.messages.filter(m => m.id > 0).length === 0 && lastMessage) {
      const isLastFromMe =
        !!lastSenderUsername &&
        lastSenderUsername.toLowerCase() === this.currentUser.username.toLowerCase();
      conv.messages = [{
        id: -conv.id,
        sender: isLastFromMe ? 'me' : 'other',
        senderName: lastSenderName || conv.name,
        senderUsername: lastSenderUsername || '',
        text: lastMessage,
        time: this.formatBackendTime(lastTime),
        status: 'read'
      }];
    }

    this.syncConversationSharedAssets(conv);
    this.saveUserConversations();
  }

  toggleBlockChat() {
    if (!this.activeChat) return;
    this.activeChat.isBlocked = !this.activeChat.isBlocked;
    this.showEmojiPicker = false;
    this.saveUserConversations();
  }

  // ================= THÀNH VIÊN NHÓM, PHÓ NHÓM, ĐỔI TRƯỞNG NHÓM & LINK MỜI =================

  private handleFriendshipEvent(ev: FriendshipEventDto): void {
    this.loadReceivedFriendRequests();
    this.loadUserConversations(this.currentUser.username, false);
    if (this.activeChat?.isGroup) {
      this.loadGroupMembers(this.activeChat);
      if (this.canModerateActiveGroup(this.activeChat)) {
        this.loadPendingJoinRequestsForGroup(this.activeChat);
      }
    }
    if (ev?.type === 'GROUP_JOIN_REQUESTED') {
      this.showToast('Có yêu cầu tham gia nhóm riêng mới đang chờ phê duyệt!');
    } else if (ev?.type === 'GROUP_JOIN_APPROVED') {
      this.showToast('Yêu cầu tham gia nhóm đã được phê duyệt!');
    }
    if (this.showAddFriendModal && this.friendSearchKeyword.trim()) {
      this.searchUsersForFriend();
    }
  }

  loadGroupMembers(chat: Conversation): void {
    if (!chat.isGroup || !this.authService.getToken()) return;
    this.chatService.getConversationMembers(chat.id).subscribe({
      next: members => {
        chat.groupMembers = members || [];
        chat.memberCount = chat.groupMembers.length;
        chat.statusText = `${chat.memberCount} thành viên`;
        const selfMember = chat.groupMembers.find(m => this.isCurrentUserMember(m));
        if (selfMember?.role) {
          chat.currentUserRole = selfMember.role.toUpperCase();
        }
        if (this.canModerateActiveGroup(chat)) {
          this.loadPendingJoinRequestsForGroup(chat);
        }
        this.syncView();
      },
      error: () => {}
    });
  }

  isActiveGroupLeader(chat: Conversation | null = this.activeChat): boolean {
    return !!chat?.isGroup && (chat.currentUserRole || '').toUpperCase() === 'ADMIN';
  }

  canModerateActiveGroup(chat: Conversation | null = this.activeChat): boolean {
    if (!chat?.isGroup) return false;
    const r = (chat.currentUserRole || '').toUpperCase();
    return r === 'ADMIN' || r === 'DEPUTY';
  }

  formatGroupRoleLabel(role?: string): string {
    const clean = (role || '').toUpperCase();
    if (clean === 'ADMIN') return 'Trưởng nhóm';
    if (clean === 'DEPUTY') return 'Phó nhóm';
    return 'Thành viên';
  }

  groupRoleBadgeClass(role?: string): string {
    const clean = (role || '').toUpperCase();
    if (clean === 'ADMIN') return 'admin';
    if (clean === 'DEPUTY') return 'deputy';
    return '';
  }

  getGroupShareUrl(chat: Conversation | null = this.activeChat): string {
    if (!chat?.inviteCode) return '';
    const origin = typeof window !== 'undefined' && window.location?.origin
      ? window.location.origin
      : 'https://chat-bln.fishu.io.vn';
    return `${origin}/join/${chat.inviteCode}`;
  }

  copyGroupShareLink(chat: Conversation | null = this.activeChat): void {
    const url = this.getGroupShareUrl(chat);
    if (!url) {
      this.showToast('Nhóm này chưa có mã liên kết mời.');
      return;
    }
    if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
      navigator.clipboard.writeText(url).then(
        () => this.showToast('Đã sao chép liên kết mời nhóm!'),
        () => this.fallbackCopyText(url)
      );
    } else {
      this.fallbackCopyText(url);
    }
  }

  private fallbackCopyText(text: string): void {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      this.showToast('Đã sao chép liên kết mời nhóm!');
    } catch {
      this.showToast(`Link mời nhóm: ${text}`);
    }
  }

  regenerateActiveGroupInviteLink(): void {
    if (!this.activeChat?.isGroup || !this.canModerateActiveGroup(this.activeChat) || this.isUpdatingGroupSettings) {
      return;
    }
    const targetChat = this.activeChat;
    if (!confirm('Tạo liên kết mời mới? Liên kết mời cũ của nhóm sẽ không còn hiệu lực.')) {
      return;
    }
    this.isUpdatingGroupSettings = true;
    this.chatService.regenerateInviteCode(targetChat.id).subscribe({
      next: res => {
        this.isUpdatingGroupSettings = false;
        targetChat.inviteCode = res.inviteCode;
        this.showToast('Đã tạo mới liên kết mời nhóm!');
        this.syncView();
      },
      error: err => {
        this.isUpdatingGroupSettings = false;
        this.showToast(err?.error?.message || 'Không thể làm mới liên kết mời.');
        this.syncView();
      }
    });
  }

  changeActiveGroupVisibility(nextVisibility: GroupVisibilityType): void {
    if (!this.activeChat?.isGroup || !this.isActiveGroupLeader(this.activeChat) || this.isUpdatingGroupSettings) {
      return;
    }
    const current = ((this.activeChat.groupVisibility || 'PUBLIC') as string).toUpperCase();
    if (current === nextVisibility) return;

    const targetChat = this.activeChat;
    this.isUpdatingGroupSettings = true;
    this.chatService.updateGroupVisibility(targetChat.id, nextVisibility).subscribe({
      next: res => {
        this.isUpdatingGroupSettings = false;
        targetChat.groupVisibility = (res.groupVisibility as GroupVisibilityType) || nextVisibility;
        if (res.inviteCode) {
          targetChat.inviteCode = res.inviteCode;
        }
        this.showToast(
          nextVisibility === 'PRIVATE'
            ? 'Đã chuyển sang Nhóm riêng tư (cần Trưởng/Phó nhóm duyệt khi vào qua link).'
            : 'Đã chuyển sang Nhóm công khai (bấm link tham gia trực tiếp).'
        );
        this.syncView();
      },
      error: err => {
        this.isUpdatingGroupSettings = false;
        this.showToast(err?.error?.message || 'Không thể đổi chế độ nhóm.');
        this.syncView();
      }
    });
  }

  toggleDeputyRoleForMember(member: GroupMemberDto): void {
    if (!this.activeChat?.isGroup || !this.isActiveGroupLeader(this.activeChat) || this.isCurrentUserMember(member)) {
      return;
    }
    const targetChat = this.activeChat;
    const isCurrentlyDeputy = (member.role || '').toUpperCase() === 'DEPUTY';
    const nextRole: 'DEPUTY' | 'MEMBER' = isCurrentlyDeputy ? 'MEMBER' : 'DEPUTY';
    const displayName = member.fullName || member.username;

    this.chatService.updateGroupMemberRole(targetChat.id, member.id, nextRole).subscribe({
      next: updatedMembers => {
        targetChat.groupMembers = updatedMembers || [];
        this.showToast(
          nextRole === 'DEPUTY'
            ? `Đã bổ nhiệm ${displayName} làm Phó nhóm!`
            : `Đã gỡ vai trò Phó nhóm của ${displayName}.`
        );
        this.syncView();
      },
      error: err => {
        this.showToast(err?.error?.message || 'Không thể cập nhật vai trò thành viên.');
        this.syncView();
      }
    });
  }

  transferLeadershipToMember(member: GroupMemberDto): void {
    if (!this.activeChat?.isGroup || !this.isActiveGroupLeader(this.activeChat) || this.isCurrentUserMember(member)) {
      return;
    }
    const targetChat = this.activeChat;
    const displayName = member.fullName || member.username;
    if (!confirm(`Chuyển quyền Trưởng nhóm "${targetChat.name}" cho ${displayName} (@${member.username})? Bạn sẽ trở thành Thành viên thường.`)) {
      return;
    }

    this.chatService.transferGroupLeadership(targetChat.id, member.id).subscribe({
      next: updatedMembers => {
        targetChat.groupMembers = updatedMembers || [];
        targetChat.currentUserRole = 'MEMBER';
        targetChat.pendingJoinRequestCount = 0;
        targetChat.pendingJoinRequests = [];
        this.showToast(`Đã chuyển quyền Trưởng nhóm cho ${displayName}!`);
        this.syncView();
      },
      error: err => {
        this.showToast(err?.error?.message || 'Không thể chuyển quyền Trưởng nhóm.');
        this.syncView();
      }
    });
  }

  loadPendingJoinRequestsForGroup(chat: Conversation): void {
    if (!chat.isGroup || !this.canModerateActiveGroup(chat) || !this.authService.getToken()) {
      return;
    }
    this.chatService.getPendingGroupJoinRequests(chat.id).subscribe({
      next: list => {
        chat.pendingJoinRequests = list || [];
        chat.pendingJoinRequestCount = chat.pendingJoinRequests.length;
        this.syncView();
      },
      error: () => {}
    });
  }

  approveJoinRequestItem(req: GroupJoinRequestDto): void {
    if (!this.activeChat?.isGroup) return;
    const targetChat = this.activeChat;
    this.chatService.approveGroupJoinRequest(targetChat.id, req.id).subscribe({
      next: () => {
        targetChat.pendingJoinRequests = (targetChat.pendingJoinRequests || []).filter(r => r.id !== req.id);
        targetChat.pendingJoinRequestCount = targetChat.pendingJoinRequests.length;
        this.loadGroupMembers(targetChat);
        this.showToast(`Đã duyệt ${req.fullName || req.username} vào nhóm!`);
        this.syncView();
      },
      error: err => {
        this.showToast(err?.error?.message || 'Không thể duyệt yêu cầu tham gia.');
        this.syncView();
      }
    });
  }

  rejectJoinRequestItem(req: GroupJoinRequestDto): void {
    if (!this.activeChat?.isGroup) return;
    const targetChat = this.activeChat;
    this.chatService.rejectGroupJoinRequest(targetChat.id, req.id).subscribe({
      next: () => {
        targetChat.pendingJoinRequests = (targetChat.pendingJoinRequests || []).filter(r => r.id !== req.id);
        targetChat.pendingJoinRequestCount = targetChat.pendingJoinRequests.length;
        this.showToast(`Đã từ chối yêu cầu của ${req.fullName || req.username}.`);
        this.syncView();
      },
      error: err => {
        this.showToast(err?.error?.message || 'Không thể từ chối yêu cầu tham gia.');
        this.syncView();
      }
    });
  }

  extractInviteCodeFromLink(raw?: string): string | null {
    if (!raw) return null;
    const match = raw.match(/\/join\/([a-zA-Z0-9_-]+)/i);
    if (match && match[1]) {
      return match[1];
    }
    if (/^grp_[a-zA-Z0-9_-]+$/i.test(raw.trim())) {
      return raw.trim();
    }
    return null;
  }

  handleMessageLinkClick(href?: string, event?: Event): void {
    const code = this.extractInviteCodeFromLink(href);
    if (!code) return;
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.openJoinGroupModalWithCode(code);
  }

  openJoinGroupModalWithCode(rawCodeOrLink: string = ''): void {
    this.joinInviteInput = rawCodeOrLink.trim();
    this.joinInvitePreview = null;
    this.joinGroupFeedback = '';
    this.joinGroupIsError = false;
    this.isSubmittingJoinGroup = false;
    this.showJoinGroupModal = true;
    this.syncView();

    if (this.joinInviteInput) {
      this.previewGroupInvite();
    }
  }

  closeJoinGroupModal(): void {
    this.showJoinGroupModal = false;
    this.isLoadingJoinPreview = false;
    this.isSubmittingJoinGroup = false;
  }

  previewGroupInvite(): void {
    const raw = this.joinInviteInput.trim();
    if (!raw) {
      this.joinInvitePreview = null;
      return;
    }
    const code = this.extractInviteCodeFromLink(raw) || raw.replace(/\/+$/, '').split('/').pop() || raw;
    this.isLoadingJoinPreview = true;
    this.joinGroupFeedback = '';
    this.joinGroupIsError = false;
    this.syncView();

    this.chatService.getGroupInvitePreview(code).subscribe({
      next: preview => {
        this.isLoadingJoinPreview = false;
        this.joinInvitePreview = preview;
        this.syncView();
      },
      error: err => {
        this.isLoadingJoinPreview = false;
        this.joinInvitePreview = null;
        this.joinGroupIsError = true;
        this.joinGroupFeedback = err?.error?.message || 'Không tìm thấy nhóm tương ứng với liên kết hoặc mã mời này.';
        this.syncView();
      }
    });
  }

  submitJoinGroupFromModal(): void {
    const code = this.joinInvitePreview?.inviteCode ||
      this.extractInviteCodeFromLink(this.joinInviteInput) ||
      this.joinInviteInput.trim().replace(/\/+$/, '').split('/').pop() || '';
    if (!code || this.isSubmittingJoinGroup) return;

    if (this.joinInvitePreview?.alreadyMember) {
      const existing = this.conversations.find(c => c.id === this.joinInvitePreview?.conversationId);
      this.showJoinGroupModal = false;
      if (existing) {
        this.activeTab = 'messages';
        this.selectChat(existing);
      }
      return;
    }

    this.isSubmittingJoinGroup = true;
    this.joinGroupFeedback = '';
    this.joinGroupIsError = false;
    this.syncView();

    this.chatService.joinGroupByInviteCode(code).subscribe({
      next: res => {
        this.isSubmittingJoinGroup = false;
        if (res.status === 'JOINED' || res.status === 'ALREADY_MEMBER') {
          this.showJoinGroupModal = false;
          this.showToast(res.message || `Đã tham gia nhóm "${res.name}"!`);
          this.chatService.getConversations().subscribe({
            next: items => {
              this.loadUserConversations(this.currentUser.username, false);
              setTimeout(() => {
                const target = this.conversations.find(c => c.id === res.conversationId);
                if (target) {
                  this.activeTab = 'messages';
                  this.selectChat(target);
                }
              }, 250);
            },
            error: () => {
              this.loadUserConversations(this.currentUser.username, false);
            }
          });
          return;
        }

        // PENDING_APPROVAL (Nhóm riêng tư)
        if (this.joinInvitePreview) {
          this.joinInvitePreview.joinStatus = 'PENDING';
        }
        this.joinGroupIsError = false;
        this.joinGroupFeedback = res.message;
        this.syncView();
      },
      error: err => {
        this.isSubmittingJoinGroup = false;
        this.joinGroupIsError = true;
        this.joinGroupFeedback = err?.error?.message || 'Không thể tham gia nhóm lúc này.';
        this.syncView();
      }
    });
  }

  isUnfriendedPrivateChat(chat: Conversation | null): boolean {
    return !!chat && !chat.isGroup && chat.isFriend === false;
  }

  isCurrentUserMember(member: GroupMemberDto): boolean {
    return (member.username || '').toLowerCase() === this.currentUser.username.toLowerCase();
  }

  isMemberAlreadyFriend(memberId: number): boolean {
    return this.contacts.some(c => c.id === memberId);
  }

  interactWithGroupMember(member: GroupMemberDto): void {
    if (this.isCurrentUserMember(member)) return;
    const matchedContact = this.contacts.find(c => c.id === member.id);
    if (matchedContact) {
      this.selectContact(matchedContact);
      return;
    }
    this.sendFriendRequestFromChat(member.id, member.fullName || member.username);
  }

  unfriendContact(contact: Contact, event?: Event): void {
    if (event) {
      event.stopPropagation();
    }
    if (!confirm(`Hủy kết bạn với "${contact.name}"? Hai bạn sẽ trở về trạng thái chưa kết bạn và có thể kết bạn lại bất cứ lúc nào.`)) {
      return;
    }

    if (this.authService.getToken()) {
      this.chatService.unfriend(contact.id).subscribe({
        next: () => {
          this.contacts = this.contacts.filter(c => c.id !== contact.id);
          for (const conv of this.conversations) {
            if (!conv.isGroup && conv.targetUserId === contact.id) {
              conv.isFriend = false;
              conv.friendshipStatus = null;
            }
          }
          this.showToast(`Đã hủy kết bạn với ${contact.name}.`);
          this.syncView();
        },
        error: err => {
          this.showToast(err?.error?.message || 'Không thể hủy kết bạn lúc này.');
          this.syncView();
        }
      });
      return;
    }

    const targetUsername = contact.department.replace(/^@/, '').toLowerCase();
    const myUsername = this.currentUser.username.toLowerCase();
    const myFriends = this.getFriendUsernames(myUsername).filter(u => u.toLowerCase() !== targetUsername);
    localStorage.setItem(this.getFriendsStorageKey(myUsername), JSON.stringify(myFriends));
    this.loadUserContacts(this.currentUser.username);
    this.showToast(`Đã hủy kết bạn với ${contact.name}.`);
    this.syncView();
  }

  unfriendActiveChat(): void {
    if (!this.activeChat || this.activeChat.isGroup || !this.activeChat.targetUserId) return;
    const targetId = this.activeChat.targetUserId;
    const targetName = this.activeChat.name;
    if (!confirm(`Hủy kết bạn với "${targetName}"? Lịch sử tin nhắn vẫn được giữ lại và bạn có thể kết bạn lại sau.`)) {
      return;
    }

    if (this.authService.getToken()) {
      this.chatService.unfriend(targetId).subscribe({
        next: () => {
          this.contacts = this.contacts.filter(c => c.id !== targetId);
          for (const conv of this.conversations) {
            if (!conv.isGroup && conv.targetUserId === targetId) {
              conv.isFriend = false;
              conv.friendshipStatus = null;
            }
          }
          this.showEmojiPicker = false;
          this.showMediaMenu = false;
          this.showToast(`Đã hủy kết bạn với ${targetName}.`);
          this.syncView();
        },
        error: err => {
          this.showToast(err?.error?.message || 'Không thể hủy kết bạn lúc này.');
          this.syncView();
        }
      });
    }
  }

  sendFriendRequestFromChat(targetUserId?: number, displayName?: string): void {
    if (!targetUserId || !this.authService.getToken()) return;
    this.chatService.sendFriendRequest(targetUserId).subscribe({
      next: () => {
        for (const conv of this.conversations) {
          if (!conv.isGroup && conv.targetUserId === targetUserId) {
            conv.friendshipStatus = 'PENDING';
          }
        }
        this.showToast(`Đã gửi lời mời kết bạn tới ${displayName || 'người dùng'}!`);
        this.syncView();
      },
      error: err => {
        this.showToast(err?.error?.message || 'Không thể gửi lời mời kết bạn.');
        this.syncView();
      }
    });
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
    const file: File | undefined = event.target?.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      this.showToast('Ảnh đại diện vượt quá 15MB! Vui lòng chọn ảnh nhỏ hơn.');
      return;
    }

    if (this.authService.getToken()) {
      this.isUploadingAvatar = true;
      this.syncView();
      this.chatService.uploadFile(file).subscribe({
        next: res => {
          this.isUploadingAvatar = false;
          this.editFormData.avatar = res.url;
          this.showToast('Đã tải ảnh lên, bấm Lưu để cập nhật hồ sơ!');
          this.syncView();
        },
        error: err => {
          this.isUploadingAvatar = false;
          this.showToast(err?.error?.message || 'Không thể tải ảnh đại diện lên máy chủ.');
          this.syncView();
        }
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (e: any) => {
      this.editFormData.avatar = e.target.result;
      this.syncView();
    };
    reader.readAsDataURL(file);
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
