import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { IconComponent } from '../ui/icon';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class RegisterComponent implements OnInit {
  registerData = {
    lastName: '',
    firstName: '',
    username: '',
    email: '',
    phone: '',
    gender: 'Nam' as 'Nam' | 'Nữ' | 'Khác',
    dob: '',
    password: '',
    confirmPassword: ''
  };

  errorMessage = '';
  successMessage = '';
  isSubmitting = false;
  showPassword = false;
  submitted = false;
  pendingJoinCode = '';

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnInit(): void {
    this.route.queryParams.subscribe(params => {
      if (params['join']) {
        this.pendingJoinCode = params['join'];
        if (typeof sessionStorage !== 'undefined') {
          sessionStorage.setItem('chat_bln_pending_join_code', this.pendingJoinCode);
        }
      }
      this.cdr.markForCheck();
    });
  }

  onRegister(): void {
    this.submitted = true;
    this.errorMessage = '';
    this.successMessage = '';

    const { lastName, firstName, username, email, dob, password, confirmPassword } = this.registerData;

    if (!lastName.trim() || !firstName.trim() || !username.trim() || !email.trim() || !dob || !password || !confirmPassword) {
      this.errorMessage = 'Vui lòng điền đầy đủ các trường bắt buộc có dấu (*).';
      this.cdr.markForCheck();
      return;
    }

    if (username.trim().length < 3 || username.trim().length > 50) {
      this.errorMessage = 'Username phải có độ dài từ 3 đến 50 ký tự.';
      this.cdr.markForCheck();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      this.errorMessage = 'Địa chỉ email không đúng định dạng (ví dụ: ten@domain.com).';
      this.cdr.markForCheck();
      return;
    }

    const selectedDate = new Date(dob);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(selectedDate.getTime()) || selectedDate > today || selectedDate < new Date('1900-01-01')) {
      this.errorMessage = 'Ngày sinh không hợp lệ.';
      this.cdr.markForCheck();
      return;
    }

    if (password.length < 6) {
      this.errorMessage = 'Mật khẩu cần tối thiểu 6 ký tự.';
      this.cdr.markForCheck();
      return;
    }

    if (password !== confirmPassword) {
      this.errorMessage = 'Mật khẩu xác nhận chưa trùng khớp.';
      this.cdr.markForCheck();
      return;
    }

    this.isSubmitting = true;
    this.cdr.markForCheck();

    this.authService.registerApi({
      username: username.trim(),
      email: email.trim(),
      password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      fullName: `${lastName.trim()} ${firstName.trim()}`,
      dob,
      gender: this.registerData.gender || 'Khác',
      phone: this.registerData.phone.trim(),
      bio: `Xin chào, mình là ${firstName.trim()}.`
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMessage = 'Tạo tài khoản thành công. Đang chuyển tới màn hình đăng nhập...';
        this.cdr.markForCheck();
        setTimeout(() => {
          const queryParams: Record<string, string> = {
            registered: 'success',
            username: username.trim()
          };
          if (this.pendingJoinCode) {
            queryParams['join'] = this.pendingJoinCode;
          }
          this.router.navigate(['/login'], { queryParams });
        }, 250);
      },
      error: err => {
        this.isSubmitting = false;
        this.errorMessage =
          err?.status === 0
            ? 'Không thể kết nối tới máy chủ Backend.'
            : err?.error?.message || 'Đăng ký tài khoản không thành công. Vui lòng kiểm tra lại.';
        this.cdr.markForCheck();
      }
    });
  }
}
