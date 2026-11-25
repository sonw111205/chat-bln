import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ChatService } from '../../services/chat.service';
import { GroupInvitePreviewResponse } from '../../models/chat.models';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  loginData = {
    usernameOrEmail: '',
    password: ''
  };

  errorMessage: string = '';
  successMessage: string = '';
  isSubmitting: boolean = false;
  showPassword: boolean = false;
  pendingJoinCode: string = '';
  invitePreview: GroupInvitePreviewResponse | null = null;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private chatService: ChatService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    this.route.queryParams.subscribe(params => {
      if (params['registered'] === 'success') {
        this.successMessage = 'Đăng ký tài khoản thành công! Vui lòng đăng nhập.';
        if (params['username']) {
          this.loginData.usernameOrEmail = params['username'];
        }
      } else if (params['reset'] === 'success') {
        this.successMessage = 'Đổi mật khẩu thành công! Vui lòng đăng nhập với mật khẩu mới.';
        if (params['email']) {
          this.loginData.usernameOrEmail = params['email'];
        }
      }

      const joinCode = params['join'] || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('chat_bln_pending_join_code') || '' : '');
      if (joinCode && joinCode !== this.pendingJoinCode) {
        this.pendingJoinCode = joinCode;
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('chat_bln_pending_join_code', joinCode);
        }
        this.chatService.getGroupInvitePreview(joinCode).subscribe({
          next: preview => {
            this.invitePreview = preview;
            this.cdr.detectChanges();
          },
          error: () => {
            this.invitePreview = null;
          }
        });
      }
    });
  }

  onLogin() {
    this.errorMessage = '';

    const { usernameOrEmail, password } = this.loginData;

    if (!usernameOrEmail.trim() || !password) {
      this.errorMessage = 'Vui lòng điền đầy đủ tên tài khoản/email và mật khẩu!';
      return;
    }

    if (usernameOrEmail.trim().length < 3) {
      this.errorMessage = 'Tên tài khoản hoặc email không hợp lệ (tối thiểu 3 ký tự)!';
      return;
    }

    this.isSubmitting = true;
    this.authService.loginApi(usernameOrEmail, password).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
        const joinTarget = this.pendingJoinCode || (typeof sessionStorage !== 'undefined' ? sessionStorage.getItem('chat_bln_pending_join_code') || '' : '');
        if (joinTarget) {
          this.router.navigate(['/chat'], { queryParams: { join: joinTarget } });
        } else {
          this.router.navigate(['/chat']);
        }
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err?.error?.message || 'Tên tài khoản hoặc mật khẩu không chính xác! Vui lòng kiểm tra lại.';
        this.cdr.detectChanges();
      }
    });
  }
}
