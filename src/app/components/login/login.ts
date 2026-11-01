import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterModule, ActivatedRoute } from '@angular/router';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './login.html',
  styleUrl: './login.css'
})
export class LoginComponent implements OnInit {
  loginData = {
    username: '',
    password: ''
  };

  errorMessage: string = '';
  successMessage: string = ''; // Biến chứa thông báo thành công

  constructor(private router: Router, private route: ActivatedRoute) {}

  ngOnInit() {
    // Kiểm tra xem có tham số 'registered=success' trên URL không
    this.route.queryParams.subscribe(params => {
      if (params['registered'] === 'success') {
        this.successMessage = 'Đăng ký tài khoản thành công! Vui lòng đăng nhập.';
      }
    });
  }

  onLogin() {
    if (!this.loginData.username || !this.loginData.password) {
      this.errorMessage = 'Vui lòng nhập đầy đủ thông tin!';
      return;
    }

    this.errorMessage = '';
    console.log('Dữ liệu đăng nhập:', this.loginData);
    
    localStorage.setItem('user', JSON.stringify({ username: this.loginData.username }));
    alert('Đăng nhập thành công!');
  }
}