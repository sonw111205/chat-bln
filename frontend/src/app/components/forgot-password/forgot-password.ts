import { Component, OnDestroy, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPasswordComponent implements OnDestroy {
  // 1: Nhập email gửi mã OTP
  // 2: Nhập mã OTP xác thực
  // 3: Nhập mật khẩu mới
  currentStep: 1 | 2 | 3 = 1;

  email: string = '';
  otpCode: string = '';
  newPassword: string = '';
  confirmNewPassword: string = '';

  errorMessage: string = '';
  successMessage: string = '';
  infoMessage: string = '';
  isRealEmail: boolean = false;
  isSending: boolean = false;

  // Đồng hồ đếm ngược gửi lại OTP
  countdown: number = 0;
  private timerInterval: any = null;

  constructor(
    private router: Router,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnDestroy() {
    this.clearCountdown();
  }

  // BƯỚC 1: GỬI MÃ OTP VỀ GMAIL
  async onSendOtp() {
    this.errorMessage = '';
    this.infoMessage = '';

    const emailTrim = this.email.trim();
    if (!emailTrim) {
      this.errorMessage = 'Vui lòng nhập địa chỉ email của bạn!';
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailTrim)) {
      this.errorMessage = 'Địa chỉ email không đúng định dạng!';
      return;
    }

    this.isSending = true;

    try {
      const res = await this.authService.sendPasswordResetOtp(emailTrim);
      this.isSending = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Không thể gửi mã xác thực!';
        return;
      }

      this.isRealEmail = res.isRealEmail;
      this.infoMessage = res.message || `Mã xác thực đã được gửi đến hộp thư Gmail (${emailTrim}).`;
      this.currentStep = 2;
      this.startCountdown(60);
      this.cdr.detectChanges();
    } catch {
      this.isSending = false;
      this.errorMessage = 'Có lỗi xảy ra khi gửi mã OTP. Vui lòng thử lại!';
      this.cdr.detectChanges();
    }
  }

  // BƯỚC 2: XÁC THỰC MÃ OTP TỪ GMAIL
  async onVerifyOtp() {
    this.errorMessage = '';

    const otpTrim = this.otpCode.trim();
    if (!otpTrim) {
      this.errorMessage = 'Vui lòng nhập mã OTP 6 số!';
      return;
    }

    if (otpTrim.length !== 6) {
      this.errorMessage = 'Mã OTP phải có đúng 6 chữ số!';
      return;
    }

    this.isSending = true;
    const result = await this.authService.verifyOtpOnServer(this.email, otpTrim);
    this.isSending = false;

    if (!result.success) {
      this.errorMessage = result.message || 'Mã OTP không hợp lệ!';
      this.cdr.detectChanges();
      return;
    }

    this.clearCountdown();
    this.infoMessage = 'Mã OTP chính xác! Vui lòng thiết lập mật khẩu mới.';
    this.currentStep = 3;
    this.cdr.detectChanges();
  }

  // Gửi lại mã OTP
  async onResendOtp() {
    if (this.countdown > 0) return;
    await this.onSendOtp();
  }

  // BƯỚC 3: ĐẶT LẠI MẬT KHẨU MỚI
  async onResetPassword() {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.newPassword || !this.confirmNewPassword) {
      this.errorMessage = 'Vui lòng điền đầy đủ cả 2 trường mật khẩu!';
      return;
    }

    if (this.newPassword.length < 6) {
      this.errorMessage = 'Mật khẩu mới phải có tối thiểu 6 ký tự!';
      return;
    }

    if (this.newPassword !== this.confirmNewPassword) {
      this.errorMessage = 'Mật khẩu xác nhận không khớp!';
      return;
    }

    this.isSending = true;
    const result = await this.authService.resetPasswordOnServer(this.email, this.otpCode, this.newPassword);
    this.isSending = false;

    if (!result.success) {
      this.errorMessage = result.message || 'Cập nhật mật khẩu thất bại. Vui lòng thử lại!';
      this.cdr.detectChanges();
      return;
    }

    this.successMessage = 'Đặt lại mật khẩu thành công! Đang chuyển về trang Đăng nhập...';
    this.cdr.detectChanges();

    setTimeout(() => {
      this.router.navigate(['/login'], {
        queryParams: { reset: 'success', email: this.email }
      });
    }, 400);
  }

  private startCountdown(seconds: number) {
    this.clearCountdown();
    this.countdown = seconds;
    this.timerInterval = setInterval(() => {
      if (this.countdown > 0) {
        this.countdown--;
      } else {
        this.clearCountdown();
      }
    }, 1000);
  }

  private clearCountdown() {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
}
