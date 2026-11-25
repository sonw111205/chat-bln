import { ChangeDetectionStrategy, ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { IconComponent } from '../ui/icon';

@Component({
  selector: 'app-forgot-password',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule, IconComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './forgot-password.html',
  styleUrl: './forgot-password.css'
})
export class ForgotPasswordComponent implements OnDestroy {
  currentStep: 1 | 2 | 3 = 1;

  email = '';
  otpCode = '';
  newPassword = '';
  confirmNewPassword = '';
  showPassword = false;

  errorMessage = '';
  successMessage = '';
  infoMessage = '';
  isRealEmail = false;
  isSending = false;

  countdown = 0;
  private timerInterval: ReturnType<typeof setInterval> | null = null;

  constructor(
    private router: Router,
    private authService: AuthService,
    private cdr: ChangeDetectorRef
  ) {}

  ngOnDestroy(): void {
    this.clearCountdown();
  }

  async onSendOtp(): Promise<void> {
    this.errorMessage = '';
    this.infoMessage = '';

    const emailTrim = this.email.trim();
    if (!emailTrim) {
      this.errorMessage = 'Vui lòng nhập địa chỉ email đã đăng ký.';
      this.cdr.markForCheck();
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(emailTrim)) {
      this.errorMessage = 'Địa chỉ email không đúng định dạng.';
      this.cdr.markForCheck();
      return;
    }

    this.isSending = true;
    this.cdr.markForCheck();

    try {
      const res = await this.authService.sendPasswordResetOtp(emailTrim);
      this.isSending = false;

      if (!res.success) {
        this.errorMessage = res.message || 'Không thể gửi mã xác thực.';
        this.cdr.markForCheck();
        return;
      }

      this.isRealEmail = res.isRealEmail;
      this.infoMessage = res.message || `Đã tạo mã xác thực cho ${emailTrim}.`;
      this.currentStep = 2;
      this.startCountdown(60);
      this.cdr.markForCheck();
    } catch {
      this.isSending = false;
      this.errorMessage = 'Có lỗi xảy ra khi yêu cầu mã OTP. Vui lòng thử lại.';
      this.cdr.markForCheck();
    }
  }

  async onVerifyOtp(): Promise<void> {
    this.errorMessage = '';

    const otpTrim = this.otpCode.trim();
    if (otpTrim.length !== 6) {
      this.errorMessage = 'Vui lòng nhập đúng mã OTP 6 chữ số.';
      this.cdr.markForCheck();
      return;
    }

    this.isSending = true;
    this.cdr.markForCheck();
    const result = await this.authService.verifyOtpOnServer(this.email, otpTrim);
    this.isSending = false;

    if (!result.success) {
      this.errorMessage = result.message || 'Mã OTP không hợp lệ hoặc đã hết hạn.';
      this.cdr.markForCheck();
      return;
    }

    this.clearCountdown();
    this.infoMessage = 'Đã xác minh mã OTP. Vui lòng nhập mật khẩu mới.';
    this.currentStep = 3;
    this.cdr.markForCheck();
  }

  async onResendOtp(): Promise<void> {
    if (this.countdown > 0 || this.isSending) return;
    await this.onSendOtp();
  }

  async onResetPassword(): Promise<void> {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.newPassword || !this.confirmNewPassword) {
      this.errorMessage = 'Vui lòng nhập đầy đủ mật khẩu mới và xác nhận.';
      this.cdr.markForCheck();
      return;
    }

    if (this.newPassword.length < 6) {
      this.errorMessage = 'Mật khẩu mới cần tối thiểu 6 ký tự.';
      this.cdr.markForCheck();
      return;
    }

    if (this.newPassword !== this.confirmNewPassword) {
      this.errorMessage = 'Mật khẩu xác nhận không khớp.';
      this.cdr.markForCheck();
      return;
    }

    this.isSending = true;
    this.cdr.markForCheck();
    const result = await this.authService.resetPasswordOnServer(this.email, this.otpCode, this.newPassword);
    this.isSending = false;

    if (!result.success) {
      this.errorMessage = result.message || 'Cập nhật mật khẩu không thành công.';
      this.cdr.markForCheck();
      return;
    }

    this.successMessage = 'Đã cập nhật mật khẩu mới. Đang chuyển về đăng nhập...';
    this.cdr.markForCheck();

    setTimeout(() => {
      this.router.navigate(['/login'], {
        queryParams: { reset: 'success', email: this.email }
      });
    }, 300);
  }

  private startCountdown(seconds: number): void {
    this.clearCountdown();
    this.countdown = seconds;
    this.timerInterval = setInterval(() => {
      if (this.countdown > 0) {
        this.countdown--;
        this.cdr.markForCheck();
      } else {
        this.clearCountdown();
      }
    }, 1000);
  }

  private clearCountdown(): void {
    if (this.timerInterval) {
      clearInterval(this.timerInterval);
      this.timerInterval = null;
    }
  }
}
