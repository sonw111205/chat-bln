import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule } from '@angular/router';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './register.html',
  styleUrl: './register.css'
})
export class RegisterComponent {
  registerData = {
    username: '',
    email: '',
    password: ''
  };

  errorMessage: string = '';
  successMessage: string = ''; // <-- Thêm dòng khai báo biến này vào là hết lỗi ngay!

  constructor(private router: Router) {}

  onRegister() {
    if (!this.registerData.username || !this.registerData.email || !this.registerData.password) {
      this.errorMessage = 'Vui lòng điền đầy đủ thông tin!';
      return;
    }

    this.errorMessage = '';
    console.log('Dữ liệu đăng ký:', this.registerData);
    
    // Chuyển hướng sang trang login và kèm theo thông báo thành công qua queryParams
    this.router.navigate(['/login'], { 
      queryParams: { registered: 'success' } 
    });
  }
}