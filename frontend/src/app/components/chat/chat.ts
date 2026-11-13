import { Component, OnInit, ElementRef, ViewChild, AfterViewChecked, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.service';
import { WebSocketService } from '../../services/websocket.service';
import { MessageDto } from '../../models/chat.models';

export interface Message {
  id: number;
  sender: 'me' | 'other';
  text: string;
  time: string;
  status?: 'sent' | 'delivered' | 'read';
}

export interface SharedFile {
  name: string;
  size: string;
  type: string;
  date: string;
}

export interface Conversation {
  id: number;
  name: string;
  avatar: string;
  online: boolean;
  statusText?: string;
  unreadCount: number;
  gender: 'Nam' | 'Nữ' | 'Khác';
  dob: string;
  phone: string;
  email: string;
  bio: string;
  sharedImages: string[];
  sharedFiles: SharedFile[];
  messages: Message[];
  targetUserId?: number;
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
export class ChatComponent implements OnInit, AfterViewChecked, OnDestroy {
  @ViewChild('chatScrollContainer') private chatScrollContainer!: ElementRef;

  showProfileModal = false;
  isEditingProfile = false;
  profileSaveSuccess = false;
  showFriendDetails = true;

  currentUser: UserProfile = {
    id: 1,
    username: '',
    displayName: '',
    email: '',
    phone: '',
    gender: 'Nam',
    dob: '',
    bio: '',
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=CurrentUser'
  };

  editFormData: UserProfile = { ...this.currentUser };

  presetAvatars: string[] = [
    'https://api.dicebear.com/7.x/avataaars/svg?seed=CurrentUser',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Sophia',
    'https://api.dicebear.com/7.x/bottts/svg?seed=CyberBLN'
  ];

  activeTab: 'messages' | 'contacts' = 'messages';
  searchTerm = '';
  newMessageText = '';
  private shouldScrollToBottom = false;

  conversations: Conversation[] = [];
  contacts: Contact[] = [];
  activeChat: Conversation | null = null;

  constructor(
    private router: Router,
    private authService: AuthService,
    private chatService: ChatService,
    private webSocketService: WebSocketService
  ) {}

  ngOnInit() {
    if (!this.authService.isLoggedIn()) {
      this.router.navigate(['/login']);
      return;
    }

    this.loadCurrentUserProfile();
    this.loadConversations();
    this.loadFriends();
    this.webSocketService.connect();
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  ngOnDestroy() {
    this.webSocketService.disconnect();
  }

  loadCurrentUserProfile(): void {
    const cachedUser = this.authService.getCurrentUser();
    if (cachedUser) {
      this.currentUser = {
        id: cachedUser.id || 1,
        username: cachedUser.username || '',
        displayName: cachedUser.fullName || cachedUser.username,
        email: cachedUser.email || '',
        phone: cachedUser.phone || '',
        gender: cachedUser.gender || 'Nam',
        dob: cachedUser.dob || '',
        bio: cachedUser.bio || '',
        avatar: cachedUser.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${cachedUser.username}`
      };
      this.editFormData = { ...this.currentUser };
    }

    this.authService.getProfile().subscribe({
      next: (profile) => {
        this.currentUser.id = profile.id;
        this.currentUser.username = profile.username;
        this.currentUser.displayName = profile.fullName;
        if (profile.avatarUrl) {
          this.currentUser.avatar = profile.avatarUrl;
        }
        this.editFormData = { ...this.currentUser };
      },
      error: () => {}
    });
  }

  loadConversations(): void {
    this.chatService.getConversations().subscribe({
      next: (items) => {
        this.conversations = items.map(item => ({
          id: item.id,
          name: item.name || 'Hội thoại',
          avatar: item.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${item.name || item.id}`,
          online: !!item.isOnline,
          statusText: item.isOnline ? 'Đang hoạt động' : 'Ngoại tuyến',
          unreadCount: 0,
          gender: 'Khác',
          dob: '',
          phone: '',
          email: '',
          bio: '',
          sharedImages: [],
          sharedFiles: [],
          messages: [],
          targetUserId: item.targetUserId
        }));

        if (this.conversations.length > 0 && !this.activeChat) {
          this.selectChat(this.conversations[0]);
        }
      },
      error: () => {}
    });
  }

  loadFriends(): void {
    this.chatService.getFriends().subscribe({
      next: (friends) => {
        this.contacts = friends.map(f => ({
          id: f.id,
          name: f.fullName,
          avatar: f.avatarUrl || `https://api.dicebear.com/7.x/avataaars/svg?seed=${f.username}`,
          phone: '',
          online: f.isOnline,
          department: `@${f.username}`
        }));
      },
      error: () => {}
    });
  }

  get filteredConversations(): Conversation[] {
    if (!this.searchTerm.trim()) {
      return this.conversations;
    }
    const keyword = this.searchTerm.toLowerCase();
    return this.conversations.filter(c =>
      c.name.toLowerCase().includes(keyword) ||
      (c.messages.length > 0 && c.messages[c.messages.length - 1].text.toLowerCase().includes(keyword))
    );
  }

  get filteredContacts(): Contact[] {
    if (!this.searchTerm.trim()) {
      return this.contacts;
    }
    const keyword = this.searchTerm.toLowerCase();
    return this.contacts.filter(c =>
      c.name.toLowerCase().includes(keyword) ||
      c.department.toLowerCase().includes(keyword)
    );
  }

  getLastMessage(chat: Conversation): Message | null {
    if (!chat.messages || chat.messages.length === 0) return null;
    return chat.messages[chat.messages.length - 1];
  }

  selectChat(chat: Conversation) {
    if (this.activeChat) {
      this.webSocketService.unsubscribe(`/topic/conversations/${this.activeChat.id}`);
    }

    this.activeChat = chat;
    chat.unreadCount = 0;
    this.shouldScrollToBottom = true;

    this.chatService.getMessages(chat.id).subscribe({
      next: (history) => {
        chat.messages = history.messages.map(m => this.mapMessageDtoToUi(m));
        this.shouldScrollToBottom = true;
      },
      error: () => {}
    });

    this.webSocketService.subscribe(`/topic/conversations/${chat.id}`, (incoming: MessageDto) => {
      if (this.activeChat && this.activeChat.id === incoming.conversationId) {
        const uiMsg = this.mapMessageDtoToUi(incoming);
        const alreadyExists = this.activeChat.messages.some(m => m.id === uiMsg.id);
        if (!alreadyExists) {
          this.activeChat.messages.push(uiMsg);
          this.shouldScrollToBottom = true;
        }
      }
    });
  }

  private mapMessageDtoToUi(m: MessageDto): Message {
    const isMe = m.sender.username === this.currentUser.username;
    const timeStr = m.createdAt ? new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : '';
    return {
      id: m.id,
      sender: isMe ? 'me' : 'other',
      text: m.content,
      time: timeStr,
      status: 'read'
    };
  }

  selectContact(contact: Contact) {
    const existingChat = this.conversations.find(c => c.targetUserId === contact.id || c.name === contact.name);
    if (existingChat) {
      this.activeTab = 'messages';
      this.selectChat(existingChat);
      return;
    }

    this.chatService.createPrivateConversation(contact.id).subscribe({
      next: (conv) => {
        const newChat: Conversation = {
          id: conv.id,
          name: contact.name,
          avatar: contact.avatar,
          online: contact.online,
          statusText: contact.online ? 'Đang hoạt động' : 'Ngoại tuyến',
          unreadCount: 0,
          gender: 'Khác',
          dob: '',
          phone: contact.phone,
          email: '',
          bio: '',
          sharedImages: [],
          sharedFiles: [],
          messages: [],
          targetUserId: contact.id
        };
        this.conversations.unshift(newChat);
        this.activeTab = 'messages';
        this.selectChat(newChat);
      },
      error: () => {
        this.activeTab = 'messages';
      }
    });
  }

  toggleFriendDetails() {
    this.showFriendDetails = !this.showFriendDetails;
  }

  sendMessage() {
    const text = this.newMessageText.trim();
    if (!text || !this.activeChat) return;

    const convId = this.activeChat.id;
    this.newMessageText = '';

    this.chatService.sendMessage(convId, text).subscribe({
      next: (savedMsg) => {
        if (this.activeChat && this.activeChat.id === convId) {
          const uiMsg = this.mapMessageDtoToUi(savedMsg);
          if (!this.activeChat.messages.some(m => m.id === uiMsg.id)) {
            this.activeChat.messages.push(uiMsg);
            this.shouldScrollToBottom = true;
          }
        }
      },
      error: () => {}
    });
  }

  onKeyDown(event: KeyboardEvent) {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      this.sendMessage();
    }
  }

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
      };
      reader.readAsDataURL(file);
    }
  }

  saveProfile() {
    if (!this.editFormData.displayName.trim()) {
      alert('Tên hiển thị không được để trống!');
      return;
    }

    this.currentUser = { ...this.editFormData };
    this.authService.setCurrentUser({
      id: this.currentUser.id,
      username: this.currentUser.username,
      fullName: this.currentUser.displayName,
      email: this.currentUser.email,
      dob: this.currentUser.dob,
      phone: this.currentUser.phone,
      gender: this.currentUser.gender,
      bio: this.currentUser.bio,
      avatar: this.currentUser.avatar
    });

    this.isEditingProfile = false;
    this.profileSaveSuccess = true;

    setTimeout(() => {
      this.profileSaveSuccess = false;
    }, 3000);
  }

  onLogout() {
    this.authService.logout();
    this.webSocketService.disconnect();
    this.router.navigate(['/login']);
  }

  private scrollToBottom(): void {
    try {
      if (this.chatScrollContainer) {
        this.chatScrollContainer.nativeElement.scrollTop = this.chatScrollContainer.nativeElement.scrollHeight;
      }
    } catch {}
  }
}
