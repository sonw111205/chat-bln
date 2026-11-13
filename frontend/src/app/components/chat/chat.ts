import { Component, OnInit, ElementRef, ViewChild, AfterViewChecked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

export interface Message {
  id: number;
  sender: 'me' | 'other';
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
export class ChatComponent implements OnInit, AfterViewChecked {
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

  // Bật/tắt Cột 4 (Thông tin bạn bè)
  showFriendDetails: boolean = true;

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

  constructor(private router: Router, private authService: AuthService) {}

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

    if (this.conversations.length > 0) {
      this.selectChat(this.conversations[0]);
    }
  }

  private getConversationsStorageKey(username: string): string {
    return `chat_bln_conversations_${username.toLowerCase()}`;
  }

  private loadUserConversations(username: string): void {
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
  }

  selectContact(contact: Contact) {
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
  }

  togglePinChat() {
    if (!this.activeChat) return;
    this.activeChat.isPinned = !this.activeChat.isPinned;
    this.saveUserConversations();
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
    this.authService.updateUserProfile({
      username: this.currentUser.username,
      fullName: this.currentUser.displayName,
      phone: this.currentUser.phone,
      gender: this.currentUser.gender,
      dob: this.currentUser.dob,
      bio: this.currentUser.bio,
      avatar: this.currentUser.avatar
    });

    this.isEditingProfile = false;
    this.profileSaveSuccess = true;

    setTimeout(() => {
      this.profileSaveSuccess = false;
    }, 3000);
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
