import {
  ChangeDetectionStrategy,
  ChangeDetectorRef,
  Component,
  ElementRef,
  HostListener,
  OnDestroy,
  OnInit,
  ViewChild
} from '@angular/core';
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
import { IconComponent } from '../ui/icon';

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
  imports: [CommonModule, FormsModule, RouterModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './chat.html',
  styleUrl: './chat.css'
})
export class ChatComponent implements OnInit, OnDestroy {
  @ViewChild('chatScrollContainer') private chatScrollContainer?: ElementRef<HTMLElement>;
  @ViewChild('inChatSearchInput') private inChatSearchInput?: ElementRef<HTMLInputElement>;
  @ViewChild('composerInput') private composerInput?: ElementRef<HTMLInputElement>;
  @ViewChild('emojiMartHost') private emojiMartHost?: ElementRef<HTMLElement>;

  showProfileModal = false;
  isEditingProfile = false;
  profileSaveSuccess = false;

  showInChatSearch = false;
  inChatSearchTerm = '';
  showEmojiPicker = false;
  isLoadingEmojiPicker = false;
  showMediaMenu = false;
  isUploadingMedia = false;
  lightboxMedia: SharedMediaItem | null = null;
  showComposeModal = false;
  showCreateGroupModal = false;
  groupNameInput = '';
  groupVisibilityInput: GroupVisibilityType = 'PUBLIC';
  selectedGroupMembers: string[] = [];
  selectedGroupMemberIds: number[] = [];
  isCreatingGroup = false;

  showJoinGroupModal = false;
  joinInviteInput = '';
  joinInvitePreview: GroupInvitePreviewResponse | null = null;
  isLoadingJoinPreview = false;
  isSubmittingJoinGroup = false;
  joinGroupFeedback = '';
  joinGroupIsError = false;
  isUpdatingGroupSettings = false;

  isMessageSelectionMode = false;
  selectedMessageIds: Set<number> = new Set<number>();
  pendingDeleteMessageIds: number[] = [];
  showDeleteMessagesModal = false;
  isDeletingMessages = false;

  showAddFriendModal = false;
  friendSearchKeyword = '';
  friendSearchResults: UserSearchResponse[] = [];
  friendSearchLoading = false;
  hasSearchedFriends = false;
  friendActionMessage = '';
  friendActionIsError = false;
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
  isUploadingAvatar = false;

  isLoadingConversations = false;
  isLoadingMessages = false;
  conversationFilter: 'all' | 'unread' | 'groups' = 'all';

  showFriendDetails: boolean = typeof window !== 'undefined' ? window.innerWidth >= 1240 : true;
  mobileView: 'list' | 'chat' = 'list';
  isDarkMode = false;

  toastMessage = '';
  private toastTimer: ReturnType<typeof setTimeout> | null = null;
  isSavingProfile = false;

  private emojiMartModuleCache: { Picker: any; data: any } | null = null;

  currentUser: UserProfile = {
    id: 0,
    username: '',
    displayName: 'Người dùng',
    email: '',
    phone: '',
    gender: 'Khác',
    dob: '',
    bio: '',
    avatar: '/avatars/default-avatar.svg',
    presenceStatus: 'ONLINE'
  };

  readonly presenceOptions: Array<{ value: PresenceStatusType; label: string; shortLabel: string; dotClass: string }> = [
    { value: 'ONLINE', label: 'Trực tuyến', shortLabel: 'Online', dotClass: 'online' },
    { value: 'IDLE', label: 'Tạm vắng', shortLabel: 'Idle', dotClass: 'idle' },
    { value: 'SLEEP', label: 'Chế độ ngủ', shortLabel: 'Sleep', dotClass: 'sleep' },
    { value: 'DND', label: 'Không làm phiền', shortLabel: 'DND', dotClass: 'dnd' },
    { value: 'OFFLINE', label: 'Ẩn trạng thái', shortLabel: 'Offline', dotClass: 'offline' }
  ];

  editFormData: UserProfile = { ...this.currentUser };

  readonly presetAvatars: string[] = [
    '/avatars/default-avatar.svg',
    '/avatars/avatar-blue.svg',
    '/avatars/avatar-green.svg',
    '/avatars/avatar-purple.svg',
    '/avatars/avatar-teal.svg',
    '/avatars/avatar-amber.svg',
    '/avatars/avatar-rose.svg',
    '/avatars/avatar-slate.svg'
  ];

  activeTab: 'messages' | 'contacts' = 'messages';
  searchTerm = '';
  newMessageText = '';

  conversations: Conversation[] = [];
  contacts: Contact[] = [];
  activeChat: Conversation | null = null;
  readonly skeletonRows = [1, 2, 3, 4, 5];

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private chatService: ChatService,
    private wsService: WebSocketService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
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

    const realFullName =
      authUser.fullName ||
      (authUser.lastName && authUser.firstName ? `${authUser.lastName} ${authUser.firstName}` : authUser.username);

    this.currentUser = {
      id: authUser.id || 0,
      username: authUser.username,
      displayName: realFullName,
      email: authUser.email || '',
      dob: authUser.dob || '',
      phone: authUser.phone || '',
      gender: authUser.gender || 'Khác',
      bio: authUser.bio || '',
      avatar: authUser.avatar && !authUser.avatar.includes('api.dicebear.com')
        ? authUser.avatar
        : '/avatars/default-avatar.svg',
      presenceStatus: 'ONLINE'
    };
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
      this.syncView();
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.lightboxMedia) {
      this.closeLightbox();
    } else if (this.showDeleteMessagesModal) {
      this.closeDeleteMessagesModal();
    } else if (this.showJoinGroupModal) {
      this.closeJoinGroupModal();
    } else if (this.showCreateGroupModal) {
      this.closeCreateGroupModal();
    } else if (this.showAddFriendModal) {
      this.closeAddFriendModal();
    } else if (this.showComposeModal) {
      this.closeComposeModal();
    } else if (this.showProfileModal) {
      this.closeProfileModal();
    } else if (this.showEmojiPicker || this.showMediaMenu) {
      this.showEmojiPicker = false;
      this.showMediaMenu = false;
    } else if (this.isMessageSelectionMode) {
      this.exitMessageSelectionMode();
    } else if (this.showInChatSearch) {
      this.toggleInChatSearch();
    } else if (typeof window !== 'undefined' && window.innerWidth < 1240 && this.showFriendDetails) {
      this.showFriendDetails = false;
    }
    this.syncView();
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
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem('chat_bln_theme', next);
    }
    if (this.showEmojiPicker) {
      setTimeout(() => this.mountEmojiMartPicker(), 0);
    }
    this.syncView();
  }

  switchPrimaryTab(tab: 'messages' | 'contacts'): void {
    this.activeTab = tab;
    this.mobileView = 'list';
    this.syncView();
  }

  setConversationFilter(filter: 'all' | 'unread' | 'groups'): void {
    this.conversationFilter = filter;
    this.syncView();
  }

  backToMobileList(): void {
    this.mobileView = 'list';
    if (typeof window !== 'undefined' && window.innerWidth < 1240) {
      this.showFriendDetails = false;
    }
    this.syncView();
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
    }, 3400);
  }

  dismissToast(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
    this.toastMessage = '';
    this.syncView();
  }

  formatPresenceStatus(isOnline?: boolean, lastSeen?: string, presenceStatus?: string): string {
    if (isOnline) {
      const normalized = this.normalizePresenceStatus(presenceStatus);
      if (normalized === 'IDLE') return 'Tạm vắng';
      if (normalized === 'SLEEP') return 'Chế độ ngủ';
      if (normalized === 'DND') return 'Không làm phiền';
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
    return this.normalizePresenceStatus(presenceStatus).toLowerCase();
  }

  myPresenceDotClass(): string {
    return this.normalizePresenceStatus(this.currentUser.presenceStatus).toLowerCase();
  }

  myPresenceLabel(): string {
    const mode = this.normalizePresenceStatus(this.currentUser.presenceStatus);
    return this.presenceOptions.find(o => o.value === mode)?.label || 'Trực tuyến';
  }

  changeMyPresence(mode: PresenceStatusType): void {
    const prev = this.currentUser.presenceStatus || 'ONLINE';
    this.currentUser.presenceStatus = mode;
    this.editFormData.presenceStatus = mode;
    this.syncView();

    if (!this.authService.getToken()) {
      this.showToast(`Đã chuyển trạng thái sang ${this.myPresenceLabel()}.`);
      return;
    }

    this.chatService.updateMyPresence(mode).subscribe({
      next: updated => {
        const nextMode = this.normalizePresenceStatus(updated.presenceStatus || mode);
        this.currentUser.presenceStatus = nextMode;
        this.editFormData.presenceStatus = nextMode;
        this.showToast(`Đã chuyển trạng thái sang ${this.myPresenceLabel()}.`);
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

  resolveAvatarUrl(url?: string, isGroup = false): string {
    if (!url || url.includes('api.dicebear.com')) {
      return isGroup ? '/avatars/group-avatar.svg' : '/avatars/default-avatar.svg';
    }
    return this.chatService.resolveAssetUrl(url) || (isGroup ? '/avatars/group-avatar.svg' : '/avatars/default-avatar.svg');
  }

  isGroupedWithPrev(index: number, list: Message[]): boolean {
    if (index <= 0 || index >= list.length) return false;
    const curr = list[index];
    const prev = list[index - 1];
    if (curr.sender !== prev.sender) return false;
    if (curr.sender === 'other' && curr.senderUsername !== prev.senderUsername) return false;
    return curr.time === prev.time;
  }

  private scheduleScrollToBottom(): void {
    if (typeof requestAnimationFrame !== 'undefined') {
      requestAnimationFrame(() => {
        const el = this.chatScrollContainer?.nativeElement;
        if (el) {
          el.scrollTop = el.scrollHeight;
        }
      });
    }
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
          avatar: this.resolveAvatarUrl(profile.avatarUrl),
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
      this.loadUserConversations(this.currentUser.username, false);
      return;
    }

    if (conv.messages.some(m => m.id === dto.id)) return;

    conv.messages = conv.messages.filter(m => m.id > 0);

    const mapped = this.mapBackendMessage(dto);
    conv.messages = [...conv.messages, mapped];
    this.syncConversationSharedAssets(conv);

    const idx = this.conversations.indexOf(conv);
    if (idx > 0) {
      const next = [...this.conversations];
      next.splice(idx, 1);
      next.unshift(conv);
      this.conversations = next;
    }

    if (this.activeChat?.id === conv.id) {
      this.syncView();
      this.scheduleScrollToBottom();
      return;
    }

    if (mapped.sender === 'other') {
      conv.unreadCount = (conv.unreadCount || 0) + 1;
    }

    this.syncView();
  }

  ngOnDestroy(): void {
    if (this.toastTimer) clearTimeout(this.toastTimer);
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
    const detectedLink = attType === 'LINK' && dto.attachmentUrl ? dto.attachmentUrl : linkInfo?.url;
    const detectedLabel =
      linkInfo?.label || dto.attachmentName || (detectedLink ? this.getHostname(detectedLink) : undefined);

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

  private loadUserConversations(username: string, autoSelectFirst = true): void {
    if (this.authService.getToken()) {
      if (this.conversations.length === 0) {
        this.isLoadingConversations = true;
        this.syncView();
      }
      this.chatService.getConversations().subscribe({
        next: items => {
          this.isLoadingConversations = false;
          const prevActiveId = this.activeChat?.id;
          const prevMap = new Map(this.conversations.map(c => [c.id, c]));

          this.conversations = items.map(item => {
            const existing = prevMap.get(item.id);
            const isGroup = item.type === 'GROUP';
            const matchedContact = item.targetUserId
              ? this.contacts.find(c => c.id === item.targetUserId)
              : undefined;
            const isLastFromMe =
              !!item.lastMessageSenderUsername &&
              item.lastMessageSenderUsername.toLowerCase() === this.currentUser.username.toLowerCase();
            const previewMessages: Message[] = item.lastMessage
              ? [
                  {
                    id: -item.id,
                    sender: isLastFromMe ? 'me' : 'other',
                    senderName: item.lastMessageSenderName || item.name || '',
                    senderUsername: item.lastMessageSenderUsername || '',
                    text: item.lastMessage,
                    time: this.formatBackendTime(item.lastMessageTime),
                    status: 'read'
                  }
                ]
              : [];

            return {
              id: item.id,
              name: item.name || `Hội thoại #${item.id}`,
              targetUserId: item.targetUserId,
              targetUsername:
                item.targetUsername ||
                existing?.targetUsername ||
                matchedContact?.department?.replace(/^@/, ''),
              avatar: this.resolveAvatarUrl(item.avatarUrl, isGroup),
              online: !!item.isOnline,
              presenceStatus: item.presenceStatus || (item.isOnline ? 'ONLINE' : 'OFFLINE'),
              statusText: isGroup
                ? `${item.memberCount || item.members?.length || existing?.groupMembers?.length || 1} thành viên`
                : this.formatPresenceStatus(item.isOnline, item.lastSeen, item.presenceStatus),
              unreadCount: existing?.unreadCount || 0,
              isPinned: existing?.isPinned,
              isMuted: existing?.isMuted,
              isBlocked: existing?.isBlocked,
              isGroup,
              groupVisibility:
                item.groupVisibility || existing?.groupVisibility || (isGroup ? 'PUBLIC' : undefined),
              inviteCode: item.inviteCode || existing?.inviteCode,
              pendingJoinRequestCount:
                item.pendingJoinRequestCount ?? existing?.pendingJoinRequestCount ?? 0,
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
              sharedMedia: existing?.sharedMedia || [],
              sharedFiles: existing?.sharedFiles || [],
              messages:
                existing && existing.messages.some(m => m.id > 0) ? existing.messages : previewMessages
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
          this.isLoadingConversations = false;
          this.conversations = [];
          this.syncView();
        }
      });
      return;
    }

    if (typeof localStorage === 'undefined') {
      this.conversations = [];
      return;
    }
    const key = this.getConversationsStorageKey(username);
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        this.conversations = JSON.parse(saved);
      } catch {
        this.conversations = [];
      }
    } else {
      this.conversations = [];
    }
  }

  private saveUserConversations(): void {
    if (!this.currentUser.username || typeof localStorage === 'undefined') return;
    const key = this.getConversationsStorageKey(this.currentUser.username);
    localStorage.setItem(key, JSON.stringify(this.conversations));
  }

  private getFriendsStorageKey(username: string): string {
    return `chat_bln_friends_${username.toLowerCase()}`;
  }

  private getFriendUsernames(username: string): string[] {
    if (typeof localStorage === 'undefined') return [];
    const key = this.getFriendsStorageKey(username);
    const saved = localStorage.getItem(key);
    if (saved) {
      try {
        return JSON.parse(saved);
      } catch {
        return [];
      }
    }
    return [];
  }

  private loadUserContacts(username: string): void {
    const friendUsernames = this.getFriendUsernames(username).map(u => u.toLowerCase());
    const users = this.authService.getUsers();
    this.contacts = users
      .filter(
        u =>
          u.username.toLowerCase() !== username.toLowerCase() &&
          friendUsernames.includes(u.username.toLowerCase())
      )
      .map(u => ({
        id: u.id || Date.now(),
        name: u.fullName || u.username,
        avatar: this.resolveAvatarUrl(u.avatar),
        phone: u.phone || '',
        online: true,
        department: `@${u.username}`
      }));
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

    if (typeof localStorage === 'undefined') return;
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
    this.syncView();
  }

  closeAddFriendModal(): void {
    this.showAddFriendModal = false;
    this.syncView();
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
    this.friendSearchResults = this.authService
      .getUsers()
      .filter(
        u =>
          u.username.toLowerCase() !== this.currentUser.username.toLowerCase() &&
          ((u.fullName || '').toLowerCase().includes(keyword.toLowerCase()) ||
            u.username.toLowerCase().includes(keyword.toLowerCase()))
      )
      .map(u => ({
        id: u.id || Date.now(),
        username: u.username,
        fullName: u.fullName || u.username,
        avatarUrl: this.resolveAvatarUrl(u.avatar),
        isOnline: true,
        isFriend: myFriends.includes(u.username.toLowerCase()),
        friendshipStatus: myFriends.includes(u.username.toLowerCase()) ? 'ACCEPTED' : undefined
      }));
    this.syncView();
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
          this.friendActionMessage = `Đã gửi lời mời kết bạn tới ${user.fullName || user.username}.`;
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

    user.friendshipStatus = 'PENDING';
    this.friendActionMessage = `Đã gửi lời mời kết bạn tới ${user.fullName || user.username}.`;
    this.syncView();
  }

  acceptFriendRequestItem(req: {
    friendshipId: number;
    userId: number;
    username: string;
    fullName: string;
    avatar: string;
  }): void {
    const token = this.authService.getToken();
    if (token) {
      this.chatService.acceptFriendRequest(req.friendshipId).subscribe({
        next: () => {
          this.receivedRequests = this.receivedRequests.filter(r => r.friendshipId !== req.friendshipId);
          this.loadReceivedFriendRequests();
          this.showToast(`Đã kết bạn với ${req.fullName}.`);
          this.syncView();
        },
        error: err => {
          this.showToast(err?.error?.message || 'Không thể xác nhận lời mời kết bạn.');
        }
      });
    }
  }

  rejectFriendRequestItem(req: {
    friendshipId: number;
    userId: number;
    username: string;
    fullName: string;
    avatar: string;
  }): void {
    const token = this.authService.getToken();
    if (token) {
      this.chatService.rejectFriendRequest(req.friendshipId).subscribe({
        next: () => {
          this.receivedRequests = this.receivedRequests.filter(r => r.friendshipId !== req.friendshipId);
          this.showToast(`Đã từ chối lời mời của ${req.fullName}.`);
          this.syncView();
        },
        error: err => {
          this.showToast(err?.error?.message || 'Không thể từ chối lời mời kết bạn.');
        }
      });
    }
  }

  cancelSentFriendRequestItem(req: {
    friendshipId: number;
    userId: number;
    username: string;
    fullName: string;
    avatar: string;
  }): void {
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
        this.showToast(`Đã thu hồi lời mời tới ${req.fullName}.`);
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

  get filteredConversations(): Conversation[] {
    const keyword = this.searchTerm.trim().toLowerCase();
    let list = !keyword
      ? this.conversations
      : this.conversations.filter(
          c =>
            c.name.toLowerCase().includes(keyword) ||
            (c.targetUsername || '').toLowerCase().includes(keyword) ||
            (c.messages.length > 0 &&
              c.messages[c.messages.length - 1].text.toLowerCase().includes(keyword))
        );

    if (this.conversationFilter === 'unread') {
      list = list.filter(c => (c.unreadCount || 0) > 0);
    } else if (this.conversationFilter === 'groups') {
      list = list.filter(c => !!c.isGroup);
    }

    return [...list].sort((a, b) => (b.isPinned ? 1 : 0) - (a.isPinned ? 1 : 0));
  }

  get visibleMessages(): Message[] {
    if (!this.activeChat) return [];
    const keyword = this.inChatSearchTerm.trim().toLowerCase();
    if (!this.showInChatSearch || !keyword) {
      return this.activeChat.messages;
    }
    return this.activeChat.messages.filter(
      m =>
        m.text.toLowerCase().includes(keyword) ||
        (m.file?.name || '').toLowerCase().includes(keyword)
    );
  }

  get filteredContacts(): Contact[] {
    if (!this.searchTerm.trim()) {
      return this.contacts;
    }
    const keyword = this.searchTerm.toLowerCase();
    return this.contacts.filter(
      c =>
        c.name.toLowerCase().includes(keyword) ||
        c.department.toLowerCase().includes(keyword) ||
        c.phone.includes(keyword)
    );
  }

  getLastMessage(chat: Conversation): Message | null {
    if (!chat.messages || chat.messages.length === 0) return null;
    return chat.messages[chat.messages.length - 1];
  }

  selectChat(chat: Conversation, pushMobile = true): void {
    this.activeChat = chat;
    chat.unreadCount = 0;
    this.showEmojiPicker = false;
    this.showMediaMenu = false;
    this.showInChatSearch = false;
    this.inChatSearchTerm = '';
    this.exitMessageSelectionMode();
    if (pushMobile) {
      this.mobileView = 'chat';
    }
    this.syncView();
    this.scheduleScrollToBottom();

    if (this.authService.getToken()) {
      this.subscribeConversationTopic(chat);
      if (chat.isGroup) {
        this.loadGroupMembers(chat);
        if (this.canModerateActiveGroup(chat)) {
          this.loadPendingJoinRequestsForGroup(chat);
        }
      }
      const hasRealMessages = chat.messages.some(m => m.id > 0);
      if (!hasRealMessages) {
        this.isLoadingMessages = true;
        this.syncView();
      }
      this.chatService.getMessages(chat.id).subscribe({
        next: res => {
          this.isLoadingMessages = false;
          chat.messages = (res.messages || []).map(m => this.mapBackendMessage(m));
          this.syncConversationSharedAssets(chat);
          this.syncView();
          if (this.activeChat?.id === chat.id) {
            this.scheduleScrollToBottom();
          }
        },
        error: () => {
          this.isLoadingMessages = false;
          this.syncView();
        }
      });
    }
  }

  selectContact(contact: Contact): void {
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
              presenceStatus: contact.presenceStatus,
              statusText: this.formatPresenceStatus(contact.online, undefined, contact.presenceStatus),
              unreadCount: 0,
              gender: 'Khác',
              dob: '',
              phone: contact.phone || '',
              email: '',
              bio: '',
              sharedImages: [],
              sharedMedia: [],
              sharedFiles: [],
              messages: []
            };
            this.conversations = [conv, ...this.conversations];
          }
          this.activeTab = 'messages';
          this.selectChat(conv);
          this.syncView();
        },
        error: err => {
          this.showToast(err?.error?.message || 'Không thể mở cuộc trò chuyện.');
        }
      });
      return;
    }

    let existingChat = this.conversations.find(c => c.name === contact.name);
    if (!existingChat) {
      existingChat = {
        id: Date.now(),
        name: contact.name,
        avatar: contact.avatar,
        online: contact.online,
        statusText: contact.online ? 'Trực tuyến' : 'Ngoại tuyến',
        unreadCount: 0,
        gender: 'Khác',
        dob: '',
        phone: contact.phone || '',
        email: '',
        bio: '',
        sharedImages: [],
        sharedMedia: [],
        sharedFiles: [],
        messages: []
      };
      this.conversations = [existingChat, ...this.conversations];
      this.saveUserConversations();
    }
    this.activeTab = 'messages';
    this.selectChat(existingChat);
  }

  toggleFriendDetails(): void {
    this.showFriendDetails = !this.showFriendDetails;
    this.syncView();
  }

  sendMessage(): void {
    const text = this.newMessageText.trim();
    if (!text || !this.activeChat || this.activeChat.isBlocked || this.isUnfriendedPrivateChat(this.activeChat)) {
      return;
    }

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
          const filtered = targetChat.messages.filter(m => m.id > 0);
          if (!filtered.some(m => m.id === dto.id)) {
            targetChat.messages = [...filtered, this.mapBackendMessage(dto)];
          } else {
            targetChat.messages = filtered;
          }
          this.syncConversationSharedAssets(targetChat);
          const idx = this.conversations.indexOf(targetChat);
          if (idx > 0) {
            const next = [...this.conversations];
            next.splice(idx, 1);
            next.unshift(targetChat);
            this.conversations = next;
          }
          this.syncView();
          this.scheduleScrollToBottom();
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
      text,
      time: currentTime,
      status: 'read',
      linkUrl: localLink?.url,
      linkHost: localLink?.label
    };

    this.activeChat.messages = [...this.activeChat.messages, newMsg];
    this.newMessageText = '';
    this.showEmojiPicker = false;
    this.showMediaMenu = false;
    this.saveUserConversations();
    this.syncView();
    this.scheduleScrollToBottom();
  }

  startNewMessage(): void {
    this.showComposeModal = true;
    this.syncView();
  }

  closeComposeModal(): void {
    this.showComposeModal = false;
    this.syncView();
  }

  openCreateGroupFromCompose(): void {
    this.showComposeModal = false;
    this.groupNameInput = '';
    this.groupVisibilityInput = 'PUBLIC';
    this.selectedGroupMembers = [];
    this.selectedGroupMemberIds = [];
    this.showCreateGroupModal = true;
    this.syncView();
  }

  openJoinGroupFromCompose(): void {
    this.showComposeModal = false;
    this.openJoinGroupModalWithCode('');
  }

  openAddFriendFromCompose(): void {
    this.showComposeModal = false;
    this.openAddFriendModal();
  }

  selectContactFromCompose(contact: Contact): void {
    this.showComposeModal = false;
    this.selectContact(contact);
  }

  toggleInChatSearch(): void {
    this.showInChatSearch = !this.showInChatSearch;
    if (!this.showInChatSearch) {
      this.inChatSearchTerm = '';
      this.syncView();
    } else {
      this.syncView();
      setTimeout(() => this.inChatSearchInput?.nativeElement.focus(), 0);
    }
  }

  private async mountEmojiMartPicker(): Promise<void> {
    if (!this.emojiMartModuleCache) {
      this.isLoadingEmojiPicker = true;
      this.syncView();
      try {
        const [emojiMartMod, emojiDataMod] = await Promise.all([
          import('emoji-mart'),
          import('@emoji-mart/data/sets/15/apple.json')
        ]);
        this.emojiMartModuleCache = {
          Picker: (emojiMartMod as any).Picker,
          data: (emojiDataMod as any).default || emojiDataMod
        };
      } catch {
        this.isLoadingEmojiPicker = false;
        this.showEmojiPicker = false;
        this.showToast('Không thể tải bảng biểu tượng cảm xúc.');
        this.syncView();
        return;
      }
      this.isLoadingEmojiPicker = false;
      this.syncView();
    }

    setTimeout(() => {
      const host = this.emojiMartHost?.nativeElement;
      if (!host || !this.emojiMartModuleCache) return;
      host.innerHTML = '';
      const picker = new this.emojiMartModuleCache.Picker({
        data: this.emojiMartModuleCache.data,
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
    }, 0);
  }

  toggleEmojiPicker(): void {
    if (this.activeChat?.isBlocked) return;
    this.showMediaMenu = false;
    this.showEmojiPicker = !this.showEmojiPicker;
    this.syncView();
    if (this.showEmojiPicker) {
      this.mountEmojiMartPicker();
    }
  }

  insertEmoji(emoji: string): void {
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

  toggleMediaMenu(): void {
    if (this.activeChat?.isBlocked || this.isUploadingMedia) return;
    this.showEmojiPicker = false;
    this.showMediaMenu = !this.showMediaMenu;
    this.syncView();
  }

  triggerImageUpload(input: HTMLInputElement): void {
    this.showMediaMenu = false;
    input.click();
  }

  triggerVideoUpload(input: HTMLInputElement): void {
    this.showMediaMenu = false;
    input.click();
  }

  onVideoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.activeChat || this.activeChat.isBlocked) return;
    this.uploadAndSendAttachment(file);
    input.value = '';
  }

  openLightbox(url: string, kind: 'IMAGE' | 'VIDEO' = 'IMAGE'): void {
    this.lightboxMedia = { url, kind };
    this.syncView();
  }

  closeLightbox(): void {
    this.lightboxMedia = null;
    this.syncView();
  }

  onImageSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file || !this.activeChat || this.activeChat.isBlocked) return;
    this.uploadAndSendAttachment(file);
    input.value = '';
  }

  onFileSelected(event: Event): void {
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
      this.showToast('Tệp vượt quá giới hạn 50MB.');
      return;
    }

    if (this.authService.getToken()) {
      this.isUploadingMedia = true;
      this.syncView();
      this.chatService.uploadFile(file).subscribe({
        next: uploaded => {
          const prefix =
            uploaded.kind === 'IMAGE'
              ? '[Hình ảnh]'
              : uploaded.kind === 'VIDEO'
                ? '[Video]'
                : '[Tệp]';
          const caption = this.newMessageText.trim();
          const content = caption ? caption : `${prefix} ${uploaded.fileName}`;
          this.newMessageText = '';

          this.chatService
            .sendMessage(targetChat.id, content, {
              attachmentUrl: uploaded.url,
              attachmentType: uploaded.kind,
              attachmentName: uploaded.fileName,
              attachmentSize: uploaded.fileSize
            })
            .subscribe({
              next: dto => {
                this.isUploadingMedia = false;
                const filtered = targetChat.messages.filter(m => m.id > 0);
                if (!filtered.some(m => m.id === dto.id)) {
                  targetChat.messages = [...filtered, this.mapBackendMessage(dto)];
                }
                this.syncConversationSharedAssets(targetChat);
                this.syncView();
                this.scheduleScrollToBottom();
              },
              error: err => {
                this.isUploadingMedia = false;
                this.showToast(err?.error?.message || 'Không thể gửi tệp đính kèm.');
                this.syncView();
              }
            });
        },
        error: err => {
          this.isUploadingMedia = false;
          this.showToast(err?.error?.message || 'Tải tệp lên máy chủ thất bại.');
          this.syncView();
        }
      });
    }
  }

  downloadSharedFile(file: SharedFile): void {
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

  toggleMuteChat(): void {
    if (!this.activeChat) return;
    this.activeChat.isMuted = !this.activeChat.isMuted;
    this.saveUserConversations();
    this.showToast(
      this.activeChat.isMuted ? 'Đã tắt thông báo hội thoại.' : 'Đã bật thông báo hội thoại.'
    );
  }

  togglePinChat(): void {
    if (!this.activeChat) return;
    this.activeChat.isPinned = !this.activeChat.isPinned;
    this.saveUserConversations();
    this.showToast(
      this.activeChat.isPinned ? 'Đã ghim hội thoại lên đầu.' : 'Đã bỏ ghim hội thoại.'
    );
  }

  openCreateGroupModal(): void {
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
    this.syncView();
  }

  closeCreateGroupModal(): void {
    this.showCreateGroupModal = false;
    this.syncView();
  }

  toggleGroupMemberSelection(contact: Contact): void {
    const idIdx = this.selectedGroupMemberIds.indexOf(contact.id);
    if (idIdx === -1) {
      this.selectedGroupMemberIds = [...this.selectedGroupMemberIds, contact.id];
    } else {
      this.selectedGroupMemberIds = this.selectedGroupMemberIds.filter(id => id !== contact.id);
    }

    const nameIdx = this.selectedGroupMembers.indexOf(contact.name);
    if (nameIdx === -1) {
      this.selectedGroupMembers = [...this.selectedGroupMembers, contact.name];
    } else {
      this.selectedGroupMembers = this.selectedGroupMembers.filter(n => n !== contact.name);
    }
    this.syncView();
  }

  createGroupChat(): void {
    const name = this.groupNameInput.trim();
    if (!name) {
      this.showToast('Vui lòng nhập tên nhóm trò chuyện.');
      return;
    }

    if (this.authService.getToken()) {
      this.isCreatingGroup = true;
      this.syncView();
      this.chatService
        .createGroupConversation(name, this.selectedGroupMemberIds, this.groupVisibilityInput)
        .subscribe({
          next: res => {
            this.isCreatingGroup = false;
            const groupConv: Conversation = {
              id: res.id,
              name: res.name || name,
              avatar: '/avatars/group-avatar.svg',
              online: true,
              statusText: 'Nhóm trò chuyện',
              unreadCount: 0,
              isGroup: true,
              groupVisibility:
                (res.groupVisibility as GroupVisibilityType) || this.groupVisibilityInput,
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
              sharedMedia: [],
              sharedFiles: [],
              messages: []
            };
            this.conversations = [groupConv, ...this.conversations];
            this.subscribeConversationTopic(groupConv);
            this.showCreateGroupModal = false;
            this.activeTab = 'messages';
            this.selectChat(groupConv);
            this.loadGroupMembers(groupConv);
            const visLabel =
              groupConv.groupVisibility === 'PRIVATE' ? 'nhóm riêng tư' : 'nhóm công khai';
            this.chatService.sendMessage(res.id, `Đã tạo ${visLabel} "${name}".`).subscribe({
              next: dto => {
                if (!groupConv.messages.some(m => m.id === dto.id)) {
                  groupConv.messages = [...groupConv.messages, this.mapBackendMessage(dto)];
                }
                this.syncView();
                this.scheduleScrollToBottom();
              },
              error: () => {}
            });
            this.showToast(`Đã tạo ${visLabel} "${name}".`);
            this.syncView();
          },
          error: err => {
            this.isCreatingGroup = false;
            this.showToast(err?.error?.message || 'Không thể tạo nhóm trò chuyện.');
            this.syncView();
          }
        });
    }
  }

  clearChatHistory(): void {
    if (!this.activeChat) return;
    const targetChat = this.activeChat;
    const promptMsg = targetChat.isGroup
      ? this.isActiveGroupLeader(targetChat)
        ? `Giải tán nhóm "${targetChat.name}" và xóa toàn bộ lịch sử trò chuyện?`
        : `Rời khỏi nhóm "${targetChat.name}"?`
      : `Xóa cuộc trò chuyện với "${targetChat.name}"?`;
    if (!confirm(promptMsg)) return;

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
      this.showToast(`Đã hoàn tất thao tác với "${targetChat.name}".`);
      this.syncView();
    };

    if (this.authService.getToken()) {
      this.chatService.deleteConversation(targetChat.id).subscribe({
        next: () => removeFromLocalState(),
        error: err => {
          this.showToast(err?.error?.message || 'Không thể thực hiện lúc này.');
          this.syncView();
        }
      });
      return;
    }

    removeFromLocalState();
  }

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
      this.syncView();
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
    this.syncView();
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
    this.syncView();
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
            : `Đã ẩn ${idsToDelete.length} tin nhắn ở phía bạn.`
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
      conv.messages = [
        {
          id: -conv.id,
          sender: isLastFromMe ? 'me' : 'other',
          senderName: lastSenderName || conv.name,
          senderUsername: lastSenderUsername || '',
          text: lastMessage,
          time: this.formatBackendTime(lastTime),
          status: 'read'
        }
      ];
    }

    this.syncConversationSharedAssets(conv);
    this.saveUserConversations();
  }

  toggleBlockChat(): void {
    if (!this.activeChat) return;
    this.activeChat.isBlocked = !this.activeChat.isBlocked;
    this.showEmojiPicker = false;
    this.saveUserConversations();
    this.syncView();
  }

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
      this.showToast('Có yêu cầu tham gia nhóm riêng mới đang chờ duyệt.');
    } else if (ev?.type === 'GROUP_JOIN_APPROVED') {
      this.showToast('Yêu cầu tham gia nhóm của bạn đã được chấp thuận.');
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
    const origin =
      typeof window !== 'undefined' && window.location?.origin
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
        () => this.showToast('Đã sao chép liên kết mời nhóm.'),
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
      this.showToast('Đã sao chép liên kết mời nhóm.');
    } catch {
      this.showToast(`Liên kết: ${text}`);
    }
  }

  regenerateActiveGroupInviteLink(): void {
    if (
      !this.activeChat?.isGroup ||
      !this.canModerateActiveGroup(this.activeChat) ||
      this.isUpdatingGroupSettings
    ) {
      return;
    }
    const targetChat = this.activeChat;
    if (!confirm('Tạo liên kết mời mới? Liên kết cũ của nhóm sẽ bị vô hiệu hóa.')) {
      return;
    }
    this.isUpdatingGroupSettings = true;
    this.syncView();
    this.chatService.regenerateInviteCode(targetChat.id).subscribe({
      next: res => {
        this.isUpdatingGroupSettings = false;
        targetChat.inviteCode = res.inviteCode;
        this.showToast('Đã tạo liên kết mời mới.');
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
    if (
      !this.activeChat?.isGroup ||
      !this.isActiveGroupLeader(this.activeChat) ||
      this.isUpdatingGroupSettings
    ) {
      return;
    }
    const current = ((this.activeChat.groupVisibility || 'PUBLIC') as string).toUpperCase();
    if (current === nextVisibility) return;

    const targetChat = this.activeChat;
    this.isUpdatingGroupSettings = true;
    this.syncView();
    this.chatService.updateGroupVisibility(targetChat.id, nextVisibility).subscribe({
      next: res => {
        this.isUpdatingGroupSettings = false;
        targetChat.groupVisibility =
          (res.groupVisibility as GroupVisibilityType) || nextVisibility;
        if (res.inviteCode) {
          targetChat.inviteCode = res.inviteCode;
        }
        this.showToast(
          nextVisibility === 'PRIVATE'
            ? 'Đã chuyển sang Nhóm riêng tư (cần Trưởng/Phó nhóm xác thực).'
            : 'Đã chuyển sang Nhóm công khai (tham gia trực tiếp qua link).'
        );
        this.syncView();
      },
      error: err => {
        this.isUpdatingGroupSettings = false;
        this.showToast(err?.error?.message || 'Không thể cập nhật chế độ nhóm.');
        this.syncView();
      }
    });
  }

  toggleDeputyRoleForMember(member: GroupMemberDto): void {
    if (
      !this.activeChat?.isGroup ||
      !this.isActiveGroupLeader(this.activeChat) ||
      this.isCurrentUserMember(member)
    ) {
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
            ? `Đã bổ nhiệm ${displayName} làm Phó nhóm.`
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
    if (
      !this.activeChat?.isGroup ||
      !this.isActiveGroupLeader(this.activeChat) ||
      this.isCurrentUserMember(member)
    ) {
      return;
    }
    const targetChat = this.activeChat;
    const displayName = member.fullName || member.username;
    if (
      !confirm(
        `Chuyển quyền Trưởng nhóm "${targetChat.name}" cho ${displayName} (@${member.username})? Bạn sẽ trở thành Thành viên.`
      )
    ) {
      return;
    }

    this.chatService.transferGroupLeadership(targetChat.id, member.id).subscribe({
      next: updatedMembers => {
        targetChat.groupMembers = updatedMembers || [];
        targetChat.currentUserRole = 'MEMBER';
        targetChat.pendingJoinRequestCount = 0;
        targetChat.pendingJoinRequests = [];
        this.showToast(`Đã chuyển quyền Trưởng nhóm cho ${displayName}.`);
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
        targetChat.pendingJoinRequests = (targetChat.pendingJoinRequests || []).filter(
          r => r.id !== req.id
        );
        targetChat.pendingJoinRequestCount = targetChat.pendingJoinRequests.length;
        this.loadGroupMembers(targetChat);
        this.showToast(`Đã duyệt ${req.fullName || req.username} vào nhóm.`);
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
        targetChat.pendingJoinRequests = (targetChat.pendingJoinRequests || []).filter(
          r => r.id !== req.id
        );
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

  openJoinGroupModalWithCode(rawCodeOrLink = ''): void {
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
    this.syncView();
  }

  previewGroupInvite(): void {
    const raw = this.joinInviteInput.trim();
    if (!raw) {
      this.joinInvitePreview = null;
      this.joinGroupIsError = true;
      this.joinGroupFeedback = 'Vui lòng dán liên kết hoặc nhập mã mời nhóm.';
      this.syncView();
      return;
    }
    const code =
      this.extractInviteCodeFromLink(raw) || raw.replace(/\/+$/, '').split('/').pop() || raw;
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
        this.joinGroupFeedback =
          err?.error?.message || 'Không tìm thấy nhóm tương ứng với liên kết hoặc mã mời này.';
        this.syncView();
      }
    });
  }

  submitJoinGroupFromModal(): void {
    const code =
      this.joinInvitePreview?.inviteCode ||
      this.extractInviteCodeFromLink(this.joinInviteInput) ||
      this.joinInviteInput.trim().replace(/\/+$/, '').split('/').pop() ||
      '';
    if (!code || this.isSubmittingJoinGroup) return;

    if (this.joinInvitePreview?.alreadyMember) {
      const existing = this.conversations.find(
        c => c.id === this.joinInvitePreview?.conversationId
      );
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
          this.showToast(res.message || `Đã tham gia nhóm "${res.name}".`);
          this.loadUserConversations(this.currentUser.username, false);
          setTimeout(() => {
            const target = this.conversations.find(c => c.id === res.conversationId);
            if (target) {
              this.activeTab = 'messages';
              this.selectChat(target);
            }
          }, 260);
          return;
        }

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
    if (
      !confirm(
        `Hủy kết bạn với "${contact.name}"? Hai bạn có thể kết bạn lại bất cứ lúc nào.`
      )
    ) {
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
    }
  }

  unfriendActiveChat(): void {
    if (!this.activeChat || this.activeChat.isGroup || !this.activeChat.targetUserId) return;
    const targetId = this.activeChat.targetUserId;
    const targetName = this.activeChat.name;
    if (
      !confirm(
        `Hủy kết bạn với "${targetName}"? Lịch sử tin nhắn vẫn được giữ nguyên.`
      )
    ) {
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
        this.showToast(`Đã gửi lời mời kết bạn tới ${displayName || 'người dùng'}.`);
        this.syncView();
      },
      error: err => {
        this.showToast(err?.error?.message || 'Không thể gửi lời mời kết bạn.');
        this.syncView();
      }
    });
  }

  onKeyDown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

  openProfileModal(): void {
    this.editFormData = { ...this.currentUser };
    this.isEditingProfile = false;
    this.profileSaveSuccess = false;
    this.showProfileModal = true;
    this.syncView();
  }

  closeProfileModal(): void {
    this.showProfileModal = false;
    this.isEditingProfile = false;
    this.profileSaveSuccess = false;
    this.syncView();
  }

  startEditProfile(): void {
    this.editFormData = { ...this.currentUser };
    this.isEditingProfile = true;
    this.profileSaveSuccess = false;
    this.syncView();
  }

  cancelEditProfile(): void {
    this.editFormData = { ...this.currentUser };
    this.isEditingProfile = false;
    this.syncView();
  }

  selectPresetAvatar(url: string): void {
    this.editFormData.avatar = url;
    this.syncView();
  }

  onAvatarFileChange(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) return;

    if (file.size > 15 * 1024 * 1024) {
      this.showToast('Ảnh đại diện vượt quá 15MB. Vui lòng chọn tệp nhỏ hơn.');
      return;
    }

    if (this.authService.getToken()) {
      this.isUploadingAvatar = true;
      this.syncView();
      this.chatService.uploadFile(file).subscribe({
        next: res => {
          this.isUploadingAvatar = false;
          this.editFormData.avatar = res.url;
          this.showToast('Đã tải ảnh lên. Bấm Lưu để áp dụng.');
          this.syncView();
        },
        error: err => {
          this.isUploadingAvatar = false;
          this.showToast(err?.error?.message || 'Không thể tải ảnh đại diện lên máy chủ.');
          this.syncView();
        }
      });
    }
    input.value = '';
  }

  saveProfile(): void {
    if (!this.editFormData.displayName.trim()) {
      this.showToast('Tên hiển thị không được để trống.');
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
      this.showToast('Đã lưu thay đổi hồ sơ.');
      this.syncView();

      setTimeout(() => {
        this.profileSaveSuccess = false;
        this.syncView();
      }, 3000);
    };

    if (this.authService.getToken()) {
      this.isSavingProfile = true;
      this.syncView();
      this.chatService
        .updateMyProfile({
          fullName: this.editFormData.displayName.trim(),
          email: this.editFormData.email?.trim() || '',
          phone: this.editFormData.phone?.trim() || '',
          gender: this.editFormData.gender || 'Khác',
          dob: this.editFormData.dob ? this.editFormData.dob : null,
          bio: this.editFormData.bio?.trim() || '',
          avatarUrl: this.editFormData.avatar || '/avatars/default-avatar.svg'
        })
        .subscribe({
          next: updated => {
            this.editFormData.displayName = updated.fullName || this.editFormData.displayName;
            this.editFormData.email = updated.email || '';
            this.editFormData.phone = updated.phone || '';
            this.editFormData.gender = (updated.gender as 'Nam' | 'Nữ' | 'Khác') || 'Khác';
            this.editFormData.dob = updated.dob || '';
            this.editFormData.bio = updated.bio || '';
            this.editFormData.avatar = this.resolveAvatarUrl(updated.avatarUrl);
            applyLocalSave();
          },
          error: err => {
            this.isSavingProfile = false;
            this.showToast(err?.error?.message || 'Cập nhật hồ sơ không thành công.');
            this.syncView();
          }
        });
      return;
    }

    applyLocalSave();
  }

  onLogout(): void {
    this.authService.logout();
    this.router.navigate(['/login']);
  }
}
