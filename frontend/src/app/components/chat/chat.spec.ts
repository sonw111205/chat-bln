import { ChangeDetectorRef, Component } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { provideHttpClient } from '@angular/common/http';
import axe from 'axe-core';
import { ChatComponent } from './chat';

@Component({ standalone: true, template: '' })
class DummyLoginStub {}

describe('ChatComponent', () => {
  let component: ChatComponent;
  let fixture: ComponentFixture<ChatComponent>;

  beforeEach(async () => {
    localStorage.setItem('chat_bln_token', 'unit-test-jwt');
    localStorage.setItem(
      'chat_user_profile',
      JSON.stringify({
        id: 101,
        username: 'minh_tran',
        displayName: 'Trần Minh',
        email: 'minh@example.com',
        avatar: '/avatars/avatar-blue.svg',
        presenceStatus: 'ONLINE'
      })
    );

    await TestBed.configureTestingModule({
      imports: [ChatComponent],
      providers: [
        provideRouter([{ path: 'login', component: DummyLoginStub }]),
        provideHttpClient()
      ]
    }).compileComponents();

    fixture = TestBed.createComponent(ChatComponent);
    component = fixture.componentInstance;
    component.isLoadingConversations = false;
    component.conversations = [
      {
        id: 1,
        name: 'Lê Hoàng',
        targetUserId: 202,
        targetUsername: 'hoang_le',
        avatar: '/avatars/avatar-green.svg',
        online: true,
        presenceStatus: 'ONLINE',
        unreadCount: 2,
        isGroup: false,
        isFriend: true,
        gender: 'Nam',
        dob: '1999-05-10',
        phone: '0901234567',
        email: 'hoang@example.com',
        bio: 'Kỹ sư phần mềm',
        sharedImages: [],
        sharedFiles: [],
        messages: [
          {
            id: 5001,
            sender: 'other',
            senderName: 'Lê Hoàng',
            senderUsername: 'hoang_le',
            text: 'Chào Minh!',
            time: '09:15'
          },
          {
            id: 5002,
            sender: 'other',
            senderName: 'Lê Hoàng',
            senderUsername: 'hoang_le',
            text: 'Chào buổi sáng!',
            time: '09:15'
          },
          {
            id: 5003,
            sender: 'me',
            senderName: 'Trần Minh',
            senderUsername: 'minh_tran',
            text: 'Chào Hoàng, dự án tiến triển tốt nhé.',
            time: '09:16',
            status: 'read'
          }
        ]
      },
      {
        id: 2,
        name: 'Nhóm Kỹ Thuật Quiet Signal',
        avatar: '/avatars/group-avatar.svg',
        online: false,
        unreadCount: 0,
        isGroup: true,
        currentUserRole: 'ADMIN',
        groupVisibility: 'PRIVATE',
        inviteCode: 'grp_qs2026',
        pendingJoinRequestCount: 1,
        memberCount: 2,
        groupMembers: [
          { id: 101, username: 'minh_tran', fullName: 'Trần Minh', role: 'ADMIN', isOnline: true, presenceStatus: 'ONLINE' },
          { id: 202, username: 'hoang_le', fullName: 'Lê Hoàng', role: 'DEPUTY', isOnline: true, presenceStatus: 'IDLE' }
        ],
        gender: 'Khác',
        dob: '',
        phone: '',
        email: '',
        bio: 'Nhóm thiết kế giao diện tối giản',
        sharedImages: [],
        sharedFiles: [],
        messages: []
      }
    ];
    fixture.componentRef.injector.get(ChangeDetectorRef).markForCheck();
    fixture.detectChanges();
  });

  afterEach(() => {
    localStorage.clear();
    document.documentElement.removeAttribute('data-theme');
  });

  it('should sanitize legacy DiceBear placeholder avatars and parse invite links', () => {
    expect(component).toBeTruthy();
    expect(component.resolveAvatarUrl('https://api.dicebear.com/7.x/avataaars/svg?seed=test')).toBe(
      '/avatars/default-avatar.svg'
    );
    expect(component.extractInviteCodeFromLink('https://chat-bln.fishu.io.vn/join/grp_abc12345')).toBe(
      'grp_abc12345'
    );
  });

  it('should filter conversations by unread and groups and group consecutive messages', () => {
    expect(component.filteredConversations.length).toBe(2);

    component.conversationFilter = 'unread';
    expect(component.filteredConversations.length).toBe(1);
    expect(component.filteredConversations[0].id).toBe(1);

    component.conversationFilter = 'groups';
    expect(component.filteredConversations.length).toBe(1);
    expect(component.filteredConversations[0].isGroup).toBe(true);

    component.conversationFilter = 'all';
    const msgs = component.conversations[0].messages;
    expect(component.isGroupedWithPrev(0, msgs)).toBe(false);
    expect(component.isGroupedWithPrev(1, msgs)).toBe(true);
    expect(component.isGroupedWithPrev(2, msgs)).toBe(false);
  });

  it('should pass WCAG 2.2 AA accessibility checks across empty state, active conversation, and group details drawer', async () => {
    const cdr = fixture.componentRef.injector.get(ChangeDetectorRef);

    // 1. Empty stage + conversation list
    const emptyAudit = await axe.run(fixture.nativeElement, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } }
    });
    expect(emptyAudit.violations).toEqual([]);

    // 2. Active conversation with grouped messages & composer
    component.activeChat = component.conversations[0];
    cdr.markForCheck();
    fixture.detectChanges();
    const activeChatAudit = await axe.run(fixture.nativeElement, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } }
    });
    expect(activeChatAudit.violations).toEqual([]);

    // 3. Group details drawer (Admin / Deputy / Visibility / Invite Link) + Profile modal in Dark theme
    document.documentElement.setAttribute('data-theme', 'dark');
    component.activeChat = component.conversations[1];
    component.showFriendDetails = true;
    component.showProfileModal = true;
    cdr.markForCheck();
    fixture.detectChanges();
    const darkAudit = await axe.run(fixture.nativeElement, {
      runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
      rules: { 'color-contrast': { enabled: false } }
    });
    expect(darkAudit.violations).toEqual([]);
  });
});
