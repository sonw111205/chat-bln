import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';
import { AuthService } from '../../services/auth.service';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class RegisterComponent {
  registerData = {
    lastName: '',
    firstName: '',
    username: '',
    email: '',
    dob: '',
    password: '',
    confirmPassword: ''
  };

  errorMessage: string = '';
  successMessage: string = '';
  isSubmitting: boolean = false;

  constructor(private router: Router, private authService: AuthService) {}

  onRegister() {
    this.errorMessage = '';
    this.successMessage = '';

    const { lastName, firstName, username, email, dob, password, confirmPassword } = this.registerData;

    if (!lastName.trim() || !firstName.trim() || !username.trim() || !email.trim() || !dob || !password || !confirmPassword) {
      this.errorMessage = 'Vui lòng điền đầy đủ tất cả các trường thông tin!';
      return;
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      this.errorMessage = 'Địa chỉ email không đúng định dạng (VD: example@domain.com)!';
      return;
    }

    const selectedDate = new Date(dob);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(selectedDate.getTime())) {
      this.errorMessage = 'Ngày tháng năm sinh không hợp lệ!';
      return;
    }

    if (selectedDate > today) {
      this.errorMessage = 'Ngày sinh không được ở tương lai!';
      return;
    }

    if (password.length < 6) {
      this.errorMessage = 'Mật khẩu phải chứa ít nhất 6 ký tự!';
      return;
    }

    if (password !== confirmPassword) {
      this.errorMessage = 'Mật khẩu xác nhận không khớp! Vui lòng nhập lại.';
      return;
    }

    this.isSubmitting = true;
    this.authService.register({
      username: username.trim(),
      password: password,
      fullName: `${lastName.trim()} ${firstName.trim()}`
    }).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMessage = 'Đăng ký tài khoản thành công! Đang chuyển hướng sang đăng nhập...';
        setTimeout(() => {
          this.router.navigate(['/login'], { 
            queryParams: { registered: 'success', username: username.trim() } 
          });
        }, 300);
      },
      error: (err) => {
        this.isSubmitting = false;
        this.errorMessage = err.error?.message || 'Đăng ký tài khoản thất bại!';
      }
    });
  }
}
