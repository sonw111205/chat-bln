import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../services/auth.service';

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

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) { }

  ngOnInit() {
    // Kiểm tra các thông báo chuyển tiếp qua queryParams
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
    });
  }

  onLogin() {
    this.errorMessage = '';

    const { usernameOrEmail, password } = this.loginData;

    // 1. Validate dữ liệu đầu vào
    if (!usernameOrEmail.trim() || !password) {
      this.errorMessage = 'Vui lòng điền đầy đủ tên tài khoản/email và mật khẩu!';
      return;
    }

    if (usernameOrEmail.trim().length < 3) {
      this.errorMessage = 'Tên tài khoản hoặc email không hợp lệ (tối thiểu 3 ký tự)!';
      return;
    }

    // 2. Xác thực tài khoản qua Backend API (/api/auth/login)
    this.isSubmitting = true;
    this.authService.loginApi(usernameOrEmail, password).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.cdr.detectChanges();
        this.router.navigate(['/chat']);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err?.error?.message || 'Tên tài khoản hoặc mật khẩu không chính xác! Vui lòng kiểm tra lại.';
        this.cdr.detectChanges();
      }
    });
  }
}
