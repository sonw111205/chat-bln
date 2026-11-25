import { ChangeDetectionStrategy, ChangeDetectorRef, Component, ElementRef, OnInit, ViewChild } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.service';
import { GroupInvitePreviewResponse } from '../../models/chat.models';
import { IconComponent } from '../ui/icon';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  @ViewChild('usernameField') usernameField?: ElementRef<HTMLInputElement>;
  @ViewChild('passwordField') passwordField?: ElementRef<HTMLInputElement>;

  loginData = {
    usernameOrEmail: '',
    password: ''
  };

  errorMessage = '';
  successMessage = '';
  isSubmitting = false;
  showPassword = false;
  submitted = false;
  pendingJoinCode = '';
  invitePreview: GroupInvitePreviewResponse | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private chatService: ChatService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['registered'] === 'success') {
        this.successMessage = 'Tạo tài khoản thành công. Vui lòng đăng nhập để tiếp tục.';
        if (params['username']) {
          this.loginData.usernameOrEmail = params['username'];
        }
      } else if (params['reset'] === 'success') {
        this.successMessage = 'Đã đặt lại mật khẩu mới. Vui lòng đăng nhập.';
        if (params['email']) {
          this.loginData.usernameOrEmail = params['email'];
        }
      }

      const joinCode =
        params['join'] ||
        (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('chat_bln_pending_join_code') || '' : '');
      if (joinCode && joinCode !== this.pendingJoinCode) {
        this.pendingJoinCode = joinCode;
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('chat_bln_pending_join_code', joinCode);
        }
        this.chatService.getGroupInvitePreview(joinCode).subscribe({
          next: preview => {
            this.invitePreview = preview;
            this.cdr.markForCheck();
          },
          error: () => {
            this.invitePreview = null;
            this.cdr.markForCheck();
          }
        });
      }
      this.cdr.markForCheck();
    });
  }

  get usernameInvalid(): boolean {
    return this.submitted && this.loginData.usernameOrEmail.trim().length < 3;
  }

  get passwordInvalid(): boolean {
    return this.submitted && !this.loginData.password;
  }

  onLogin(): void {
    this.submitted = true;
    this.errorMessage = '';

    const usernameOrEmail = this.loginData.usernameOrEmail.trim();
    const password = this.loginData.password;

    if (!usernameOrEmail || !password) {
      this.errorMessage = 'Vui lòng nhập đầy đủ tên đăng nhập/email và mật khẩu.';
      if (!usernameOrEmail) {
        this.usernameField?.nativeElement.focus();
      } else {
        this.passwordField?.nativeElement.focus();
      }
      this.cdr.markForCheck();
      return;
    }

    if (usernameOrEmail.length < 3) {
      this.errorMessage = 'Tên tài khoản hoặc email cần tối thiểu 3 ký tự.';
      this.usernameField?.nativeElement.focus();
      this.cdr.markForCheck();
      return;
    }

    this.isSubmitting = true;
    this.cdr.markForCheck();

    this.authService.loginApi(usernameOrEmail, password).subscribe({
      next: () => {
        this.isSubmitting = false;
        const joinTarget =
          this.pendingJoinCode ||
          (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('chat_bln_pending_join_code') || '' : '');
        if (joinTarget) {
          this.router.navigate(['/chat'], { queryParams: { join: joinTarget } });
        } else {
          this.router.navigate(['/chat']);
        }
      },
      error: err => {
        this.isSubmitting = false;
        this.errorMessage =
          err?.status === 0
            ? 'Không thể kết nối máy chủ. Vui lòng kiểm tra đường truyền mạng.'
            : err?.error?.message || 'Thông tin đăng nhập chưa chính xác. Vui lòng kiểm tra lại.';
        this.cdr.markForCheck();
      }
    });
  }
}
