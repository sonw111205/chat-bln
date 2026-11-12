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

  // Quản lý trạng thái Profile Modal
  showProfileModal: boolean = false;
  isEditingProfile: boolean = false;
  profileSaveSuccess: boolean = false;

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
    avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=CurrentUser'
  };

  // Form tạm dùng khi chỉnh sửa hồ sơ cá nhân
  editFormData: UserProfile = { ...this.currentUser };

  // Danh sách avatar mẫu để người dùng chọn nhanh khi sửa profile
  presetAvatars: string[] = [
    'https://api.dicebear.com/7.x/avataaars/svg?seed=CurrentUser',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Oliver',
    'https://api.dicebear.com/7.x/avataaars/svg?seed=Sophia',
    'https://api.dicebear.com/7.x/bottts/svg?seed=CyberBLN'
  ];

  activeTab: 'messages' | 'contacts' = 'messages';
  searchTerm: string = '';
  newMessageText: string = '';
  private shouldScrollToBottom: boolean = false;

  // Dữ liệu mẫu phong phú với 4 người bạn
  conversations: Conversation[] = [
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
      sharedImages: [
        'https://picsum.photos/seed/arch1/300/200',
        'https://picsum.photos/seed/flow2/300/200',
        'https://picsum.photos/seed/code3/300/200',
        'https://picsum.photos/seed/team4/300/200'
      ],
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
      sharedImages: [
        'https://picsum.photos/seed/design1/300/200',
        'https://picsum.photos/seed/figma2/300/200',
        'https://picsum.photos/seed/palette3/300/200',
        'https://picsum.photos/seed/wireframe4/300/200'
      ],
      sharedFiles: [
        { name: 'chat_bln_ui_figma.zip', size: '4.8 MB', type: 'ZIP', date: '03/11/2026' },
        { name: 'design_tokens_colors.json', size: '32 KB', type: 'JSON', date: '31/10/2026' }
      ],
      messages: [
        { id: 1, sender: 'other', text: 'Hôm nay mình họp nhóm lúc 3h chiều đúng không cậu?', time: '08:30', status: 'read' },
        { id: 2, sender: 'me', text: 'Đúng rồi Mai, 3h trên Google Meet nhé.', time: '08:35', status: 'read' },
        { id: 3, sender: 'other', text: 'Oke, mình chuẩn bị slide báo cáo giao diện xong hết rồi nè.', time: '08:36', status: 'read' }
      ]
    },
    {
      id: 3,
      name: 'Lê Hoàng Long',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=LongLe',
      online: false,
      statusText: 'Hoạt động 20 phút trước',
      unreadCount: 0,
      gender: 'Nam',
      dob: '10/05/2001',
      phone: '0934 567 890',
      email: 'long.le@chatbln.vn',
      bio: 'DevOps Engineer & DBA. Quản lý triển khai Docker, CI/CD pipeline và cơ sở dữ liệu MySQL.',
      sharedImages: [
        'https://picsum.photos/seed/server1/300/200',
        'https://picsum.photos/seed/docker2/300/200'
      ],
      sharedFiles: [
        { name: 'docker-compose.yml', size: '12 KB', type: 'YML', date: '30/10/2026' },
        { name: 'mysql_init_script.sql', size: '84 KB', type: 'SQL', date: '29/10/2026' }
      ],
      messages: [
        { id: 1, sender: 'other', text: 'File database scripts db.sql đã merge vào nhánh main rồi đó bạn kiểm tra xem.', time: '10:00', status: 'read' },
        { id: 2, sender: 'me', text: 'Cảm ơn Long, mình đã kéo về và kiểm tra schema rất chuẩn rồi nhé.', time: '10:05', status: 'read' }
      ]
    },
    {
      id: 4,
      name: 'Phạm Thu Hà',
      avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=HaPham',
      online: true,
      statusText: 'Vừa mới truy cập',
      unreadCount: 1,
      gender: 'Nữ',
      dob: '02/09/2004',
      phone: '0901 234 567',
      email: 'ha.pham@chatbln.vn',
      bio: 'QA / QC Engineer. Kiểm thử tính năng hệ thống, viết kịch bản kiểm thử tự động và đảm bảo chất lượng phần mềm.',
      sharedImages: [
        'https://picsum.photos/seed/test1/300/200',
        'https://picsum.photos/seed/qa2/300/200',
        'https://picsum.photos/seed/bug3/300/200'
      ],
      sharedFiles: [
        { name: 'test_plan_chat_bln.xlsx', size: '340 KB', type: 'XLSX', date: '04/11/2026' },
        { name: 'checklist_responsive_ui.docx', size: '120 KB', type: 'DOCX', date: '03/11/2026' }
      ],
      messages: [
        { id: 1, sender: 'other', text: 'Bạn ơi, check giúp mình giao diện trên mobile có responsive không nhé!', time: '11:10', status: 'read' },
        { id: 2, sender: 'me', text: 'Giao diện co giãn tốt lắm Hà, các cột ẩn hiện hợp lý.', time: '11:15', status: 'read' },
        { id: 3, sender: 'other', text: 'Tuyệt, để mình test thêm tính năng gửi tin nhắn và cập nhật hồ sơ!', time: '11:16', status: 'read' }
      ]
    }
  ];

  contacts: Contact[] = [
    { id: 1, name: 'Nguyễn Văn Sơn', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SonNguyen', phone: '0912 345 678', online: true, department: 'Backend Developer' },
    { id: 2, name: 'Trần Thị Mai', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=MaiTran', phone: '0987 654 321', online: true, department: 'UI/UX Designer' },
    { id: 3, name: 'Lê Hoàng Long', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=LongLe', phone: '0934 567 890', online: false, department: 'Database Administrator' },
    { id: 4, name: 'Phạm Thu Hà', avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=HaPham', phone: '0901 234 567', online: true, department: 'QA / Tester' }
  ];

  activeChat: Conversation | null = null;

  constructor(private router: Router, private authService: AuthService) {}

  ngOnInit() {
    // 1. Nạp hồ sơ người dùng cá nhân từ AuthService (ưu tiên Họ và Tên thật)
    const authUser = this.authService.getCurrentUser();
    if (authUser) {
      const realFullName = authUser.fullName || 
        (authUser.lastName && authUser.firstName ? `${authUser.lastName} ${authUser.firstName}` : authUser.username);

      this.currentUser.username = authUser.username;
      this.currentUser.displayName = realFullName;
      this.currentUser.email = authUser.email || this.currentUser.email;
      this.currentUser.dob = authUser.dob || this.currentUser.dob;
      this.currentUser.phone = authUser.phone || this.currentUser.phone;
      this.currentUser.gender = authUser.gender || this.currentUser.gender;
      this.currentUser.bio = authUser.bio || this.currentUser.bio;
      if (authUser.avatar) {
        this.currentUser.avatar = authUser.avatar;
      }
    } else {
      const savedProfile = localStorage.getItem('user_profile');
      if (savedProfile) {
        try {
          const parsed = JSON.parse(savedProfile);
          this.currentUser = { ...this.currentUser, ...parsed };
        } catch (e) {
          console.error('Error parsing user profile:', e);
        }
      }
    }

    this.editFormData = { ...this.currentUser };

    // 2. Mặc định mở cuộc trò chuyện đầu tiên (Nguyễn Văn Sơn)
    if (this.conversations.length > 0) {
      this.selectChat(this.conversations[0]);
    }
  }

  ngAfterViewChecked() {
    if (this.shouldScrollToBottom) {
      this.scrollToBottom();
      this.shouldScrollToBottom = false;
    }
  }

  // Danh sách hội thoại lọc theo ô tìm kiếm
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
    this.shouldScrollToBottom = true;
  }

  selectContact(contact: Contact) {
    let existingChat = this.conversations.find(c => c.name === contact.name);
    if (!existingChat) {
      existingChat = {
        id: Date.now(),
        name: contact.name,
        avatar: contact.avatar,
        online: contact.online,
        statusText: contact.online ? 'Đang hoạt động' : 'Ngoại tuyến',
        unreadCount: 0,
        gender: 'Khác',
        dob: '01/01/2000',
        phone: contact.phone,
        email: `${contact.name.toLowerCase().replace(/\s+/g, '.')}@chatbln.vn`,
        bio: `${contact.department} tại dự án Chat BLN`,
        sharedImages: [],
        sharedFiles: [],
        messages: []
      };
      this.conversations.unshift(existingChat);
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
    if (!text || !this.activeChat) return;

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
    this.shouldScrollToBottom = true;

    // Giả lập tin nhắn trả lời tự động sau 1.2 giây
    const currentActiveChat = this.activeChat;
    setTimeout(() => {
      if (currentActiveChat && currentActiveChat.messages) {
        const replyTime = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
        const autoReplies = [
          'Mình đã nhận được tin nhắn nhé! 👍',
          'Đang xem nè, đợi mình một chút xíu.',
          'Ok bạn ơi, chuẩn luôn rồi!',
          'Cảm ơn bạn nhé, để mình kiểm tra thêm.'
        ];
        const randomReply = autoReplies[Math.floor(Math.random() * autoReplies.length)];
        currentActiveChat.messages.push({
          id: Date.now() + 1,
          sender: 'other',
          text: randomReply,
          time: replyTime,
          status: 'read'
        });
        this.shouldScrollToBottom = true;
      }
    }, 1200);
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
    // Lưu vào LocalStorage
    localStorage.setItem('user_profile', JSON.stringify(this.currentUser));
    localStorage.setItem('user', JSON.stringify({ username: this.currentUser.username }));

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
