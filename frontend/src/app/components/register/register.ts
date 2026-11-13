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
    lastName: '',        // Họ
    firstName: '',       // Tên
    username: '',        // Tên tài khoản
    email: '',           // Email
    dob: '',             // Ngày tháng năm sinh (YYYY-MM-DD)
    password: '',        // Mật khẩu
    confirmPassword: ''  // Xác nhận mật khẩu
  };

  errorMessage: string = '';
  successMessage: string = '';
  isSubmitting: boolean = false;

  constructor(private router: Router, private authService: AuthService) {}

  onRegister() {
    this.errorMessage = '';
    this.successMessage = '';

    const { lastName, firstName, username, email, dob, password, confirmPassword } = this.registerData;

    // 1. Kiểm tra không được bỏ trống các trường
    if (!lastName.trim() || !firstName.trim() || !username.trim() || !email.trim() || !dob || !password || !confirmPassword) {
      this.errorMessage = 'Vui lòng điền đầy đủ tất cả các trường thông tin!';
      return;
    }

    // 2. Kiểm tra định dạng Email
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email.trim())) {
      this.errorMessage = 'Địa chỉ email không đúng định dạng (VD: example@domain.com)!';
      return;
    }

    // 3. Kiểm tra Ngày tháng năm sinh hợp lệ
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

    const minDate = new Date('1900-01-01');
    if (selectedDate < minDate) {
      this.errorMessage = 'Năm sinh không hợp lệ!';
      return;
    }

    // 4. Kiểm tra độ dài mật khẩu
    if (password.length < 6) {
      this.errorMessage = 'Mật khẩu phải chứa ít nhất 6 ký tự!';
      return;
    }

    // 5. Kiểm tra mật khẩu xác nhận
    if (password !== confirmPassword) {
      this.errorMessage = 'Mật khẩu xác nhận không khớp! Vui lòng nhập lại.';
      return;
    }

    // 6. Gửi đăng ký qua AuthService (Xử lý ngay lập tức)
    const result = this.authService.register({
      username: username.trim(),
      email: email.trim(),
      password: password,
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      fullName: `${lastName.trim()} ${firstName.trim()}`,
      dob: dob,
      gender: 'Nam',
      phone: '0988 888 888',
      bio: `Chào bạn, mình là ${firstName.trim()}!`
    });

    if (!result.success) {
      this.errorMessage = result.message || 'Đăng ký tài khoản thất bại!';
      return;
    }

    this.successMessage = 'Đăng ký tài khoản thành công! Đang chuyển hướng sang đăng nhập...';
    
    setTimeout(() => {
      this.router.navigate(['/login'], { 
        queryParams: { registered: 'success', username: username.trim() } 
      });
    }, 300);
  }
}
