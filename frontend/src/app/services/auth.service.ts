import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { firstValueFrom, Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse } from '../models/chat.models';

export interface User {
  id?: number;
  username: string;
  email: string;
  password?: string;
  firstName: string;  // Tên
  lastName: string;   // Họ
  fullName: string;   // Họ và Tên đầy đủ
  dob: string;        // Ngày sinh (YYYY-MM-DD)
  phone?: string;
  gender?: 'Nam' | 'Nữ' | 'Khác';
  bio?: string;
  avatar?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly USERS_STORAGE_KEY = 'chat_bln_users';
  private readonly CURRENT_USER_KEY = 'user';
  private readonly PROFILE_STORAGE_KEY = 'user_profile';
  private readonly TOKEN_STORAGE_KEY = 'chat_bln_token';
  private readonly OTP_STORAGE_KEY = 'chat_bln_pending_otp';

  // =========================================================================
  // CẤU HÌNH GỬI EMAIL THẬT QUA EMAILJS
  // Dán 3 thông số từ https://www.emailjs.com/ vào 3 trường bên dưới:
  // =========================================================================
  public emailJsConfig = {
    serviceId: '',   // <-- Dán Service ID của bạn vào đây (VD: 'service_xxxxxx')
    templateId: '',  // <-- Dán Template ID của bạn vào đây (VD: 'template_xxxxxx')
    publicKey: ''    // <-- Dán Public Key của bạn vào đây (VD: 'xxxxxx')
  };

  constructor(private http: HttpClient) {
    this.initDefaultUsers();
  }

  // Khởi tạo danh sách người dùng mẫu nếu chưa có trong LocalStorage
  private initDefaultUsers(): void {
    const existing = localStorage.getItem(this.USERS_STORAGE_KEY);
    if (!existing) {
      const defaultUsers: User[] = [
        {
          id: 1,
          username: 'hieuee111',
          email: 'hieutham7@gmail.com',
          password: '123',
          firstName: 'Hiếu',
          lastName: 'Nguyễn Trung',
          fullName: 'Nguyễn Trung Hiếu',
          dob: '2003-06-18',
          phone: '0968 888 999',
          gender: 'Nam',
          bio: 'Fullstack Web Developer • Thành viên dự án Chat BLN.',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=CurrentUser'
        },
        {
          id: 2,
          username: 'sonw111205',
          email: 'sonhn040763@gmail.com',
          password: '123',
          firstName: 'Sơn',
          lastName: 'Nguyễn Văn',
          fullName: 'Nguyễn Văn Sơn',
          dob: '2002-08-15',
          phone: '0912 345 678',
          gender: 'Nam',
          bio: 'Backend Developer Java Spring Boot.',
          avatar: 'https://api.dicebear.com/7.x/avataaars/svg?seed=SonNguyen'
        }
      ];
      localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(defaultUsers));
    }
  }

  // Lấy toàn bộ danh sách người dùng
  getUsers(): User[] {
    try {
      const data = localStorage.getItem(this.USERS_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

  // Đăng ký tài khoản mới
  register(user: User): { success: boolean; message?: string } {
    const users = this.getUsers();

    const usernameExists = users.some(u => u.username.toLowerCase() === user.username.trim().toLowerCase());
    if (usernameExists) {
      return { success: false, message: 'Tên tài khoản này đã tồn tại trên hệ thống!' };
    }

    const emailExists = users.some(u => u.email.toLowerCase() === user.email.trim().toLowerCase());
    if (emailExists) {
      return { success: false, message: 'Địa chỉ email này đã được sử dụng!' };
    }

    const fullName = `${user.lastName.trim()} ${user.firstName.trim()}`;
    const newUser: User = {
      ...user,
      id: Date.now(),
      fullName: fullName,
      avatar: user.avatar || '/avatars/default-avatar.svg'
    };

    users.push(newUser);
    localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));

    return { success: true };
  }

  // Đăng nhập tài khoản
  login(usernameOrEmail: string, password: string): { success: boolean; message?: string; user?: User } {
    const users = this.getUsers();
    const input = usernameOrEmail.trim().toLowerCase();

    const user = users.find(u => 
      u.username.toLowerCase() === input || 
      u.email.toLowerCase() === input
    );

    if (!user || user.password !== password) {
      return { 
        success: false, 
        message: 'Tên tài khoản hoặc mật khẩu không chính xác! Vui lòng kiểm tra lại.' 
      };
    }

    this.setCurrentUser(user);
    return { success: true, user };
  }

  // Lấy người dùng đang đăng nhập
  getCurrentUser(): User | null {
    try {
      const data = localStorage.getItem(this.PROFILE_STORAGE_KEY) || localStorage.getItem(this.CURRENT_USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  // Lưu phiên đăng nhập
  setCurrentUser(user: User): void {
    localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify({ 
      username: user.username,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName
    }));

    localStorage.setItem(this.PROFILE_STORAGE_KEY, JSON.stringify(user));
  }

  // Cập nhật thông tin hồ sơ (bao gồm avatar) vào danh sách người dùng và phiên hiện tại
  updateUserProfile(updated: Partial<User> & { username: string }): void {
    const users = this.getUsers();
    const index = users.findIndex(
      u => u.username.toLowerCase() === updated.username.toLowerCase()
    );
    if (index !== -1) {
      users[index] = { ...users[index], ...updated };
      localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));
    }

    const current = this.getCurrentUser();
    if (current && current.username.toLowerCase() === updated.username.toLowerCase()) {
      this.setCurrentUser({ ...current, ...updated });
    }
  }

  // Đăng ký tài khoản mới qua Backend API (/api/auth/register)
  registerApi(user: User): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, {
      username: user.username.trim(),
      password: user.password,
      fullName: user.fullName.trim(),
      email: user.email?.trim() || null,
      phone: user.phone?.trim() || null,
      gender: user.gender || 'Khác',
      dob: user.dob || null,
      bio: user.bio?.trim() || null
    }).pipe(
      tap(res => {
        const users = this.getUsers();
        const exists = users.some(u => u.username.toLowerCase() === res.username.toLowerCase());
        if (!exists) {
          users.push({
            ...user,
            id: res.id,
            username: res.username,
            fullName: res.fullName,
            avatar: user.avatar || '/avatars/default-avatar.svg'
          });
          localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));
        }
      })
    );
  }

  // Đăng nhập qua Backend API (/api/auth/login)
  loginApi(username: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
      username: username.trim(),
      password
    }).pipe(
      tap(res => {
        localStorage.setItem(this.TOKEN_STORAGE_KEY, res.token);
        const existingLocal = this.getUsers().find(
          u => u.username.toLowerCase() === res.username.toLowerCase()
        );
        const nameParts = (res.fullName || res.username).trim().split(/\s+/);
        const firstName = existingLocal?.firstName || nameParts[nameParts.length - 1] || res.username;
        const lastName = existingLocal?.lastName || nameParts.slice(0, -1).join(' ');
        const mergedUser: User = {
          id: res.id,
          username: res.username,
          email: existingLocal?.email || '',
          firstName,
          lastName,
          fullName: res.fullName || res.username,
          dob: existingLocal?.dob || '',
          phone: existingLocal?.phone || '',
          gender: existingLocal?.gender || 'Nam',
          bio: existingLocal?.bio || '',
          avatar: existingLocal?.avatar || '/avatars/default-avatar.svg'
        };
        this.setCurrentUser(mergedUser);
      })
    );
  }

  // Lấy token JWT (dùng khi tích hợp API)
  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_STORAGE_KEY);
  }

  // Đăng xuất (thông báo backend cập nhật offline rồi xóa phiên)
  logout(): void {
    const token = this.getToken();
    if (token) {
      this.http.post(`${environment.apiUrl}/auth/logout`, {}).subscribe({
        error: () => {}
      });
    }
    this.clearLocalSession();
  }

  clearLocalSession(): void {
    localStorage.removeItem(this.TOKEN_STORAGE_KEY);
    localStorage.removeItem(this.CURRENT_USER_KEY);
    localStorage.removeItem(this.PROFILE_STORAGE_KEY);
  }

  // Gửi mã OTP xác nhận quên mật khẩu (kiểm tra tài khoản thật trên MariaDB Backend)
  async sendPasswordResetOtp(email: string): Promise<{ success: boolean; isRealEmail: boolean; otp?: string; message?: string }> {
    const inputEmail = email.trim();
    let targetEmail = inputEmail;
    let targetName = inputEmail;
    let otp = '';

    try {
      const serverRes = await firstValueFrom(
        this.http.post<{ email: string; username: string; fullName: string; otp: string }>(
          `${environment.apiUrl}/auth/forgot-password/request`,
          { email: inputEmail }
        )
      );
      targetEmail = serverRes.email || inputEmail;
      targetName = serverRes.fullName || serverRes.username || inputEmail;
      otp = serverRes.otp;
    } catch (err: any) {
      const errMsg = err?.status === 0
        ? 'Không thể kết nối tới máy chủ Backend! Hãy kiểm tra kết nối mạng.'
        : (err?.error?.message || 'Không tìm thấy tài khoản nào gắn với địa chỉ email này!');
      return {
        success: false,
        isRealEmail: false,
        message: errMsg
      };
    }

    const otpRecord = {
      email: targetEmail,
      otp: otp,
      expiredAt: Date.now() + 5 * 60 * 1000
    };
    sessionStorage.setItem(this.OTP_STORAGE_KEY, JSON.stringify(otpRecord));

    // Ghi log vào Console F12 phục vụ kiểm thử / chấm bài khi chưa gắn EmailJS
    console.log(
      `%c[Chat BLN] Đã tạo mã OTP cho ${targetEmail}: %c${otp}`,
      'color: #0d6efd; font-weight: bold;',
      'color: #198754; font-weight: bold; font-size: 18px;'
    );

    // 1. Nếu ĐÃ cấu hình EmailJS: Gửi thư thật đến hộp thư Gmail
    if (this.emailJsConfig.serviceId && this.emailJsConfig.templateId && this.emailJsConfig.publicKey) {
      try {
        const response = await fetch('https://api.emailjs.com/api/v1.0/email/send', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            service_id: this.emailJsConfig.serviceId,
            template_id: this.emailJsConfig.templateId,
            user_id: this.emailJsConfig.publicKey,
            template_params: {
              to_email: targetEmail,
              email: targetEmail,
              to_name: targetName,
              name: targetName,
              otp_code: otp,
              otp: otp,
              message: `Mã OTP xác thực của bạn là: ${otp}`
            }
          })
        });

        if (response.ok) {
          return {
            success: true,
            isRealEmail: true,
            otp: otp,
            message: `Mã xác nhận 6 số đã được gửi thành công đến hộp thư Gmail (${targetEmail}).`
          };
        }
      } catch (err) {
        console.error('Lỗi kết nối EmailJS:', err);
      }
    }

    return {
      success: true,
      isRealEmail: false,
      otp: otp,
      message: `Mã xác nhận 6 số đã được tạo cho ${targetEmail} (kiểm tra hộp thư hoặc Console F12 trong môi trường dev).`
    };
  }

  async verifyOtpOnServer(email: string, otp: string): Promise<{ success: boolean; message?: string }> {
    try {
      await firstValueFrom(
        this.http.post<{ verified: boolean }>(
          `${environment.apiUrl}/auth/forgot-password/verify`,
          { email: email.trim(), otp: otp.trim() }
        )
      );
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        message: err?.error?.message || 'Mã OTP không chính xác hoặc đã hết hạn!'
      };
    }
  }

  async resetPasswordOnServer(email: string, otp: string, newPassword: string): Promise<{ success: boolean; message?: string }> {
    try {
      await firstValueFrom(
        this.http.post<{ reset: boolean }>(
          `${environment.apiUrl}/auth/forgot-password/reset`,
          { email: email.trim(), otp: otp.trim(), newPassword }
        )
      );
      this.resetPassword(email, newPassword);
      sessionStorage.removeItem(this.OTP_STORAGE_KEY);
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        message: err?.error?.message || 'Cập nhật mật khẩu thất bại. Vui lòng thử lại!'
      };
    }
  }

  // Xác minh mã OTP
  verifyOtp(email: string, otp: string): { success: boolean; message?: string } {
    try {
      const stored = sessionStorage.getItem(this.OTP_STORAGE_KEY);
      if (!stored) {
        return { success: false, message: 'Mã xác nhận đã hết hạn hoặc chưa được tạo. Vui lòng thử lại!' };
      }

      const record = JSON.parse(stored);
      if (record.email.toLowerCase() !== email.trim().toLowerCase()) {
        return { success: false, message: 'Email xác thực không khớp!' };
      }

      if (Date.now() > record.expiredAt) {
        sessionStorage.removeItem(this.OTP_STORAGE_KEY);
        return { success: false, message: 'Mã OTP đã hết hiệu lực (quá 5 phút). Vui lòng gửi lại mã mới!' };
      }

      if (record.otp !== otp.trim()) {
        return { success: false, message: 'Mã OTP không chính xác! Vui lòng kiểm tra lại.' };
      }

      return { success: true };
    } catch {
      return { success: false, message: 'Lỗi xác minh mã OTP!' };
    }
  }

  // Đặt lại mật khẩu mới
  resetPassword(email: string, newPassword: string): boolean {
    const users = this.getUsers();
    const index = users.findIndex(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (index === -1) return false;

    users[index].password = newPassword;
    localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));
    sessionStorage.removeItem(this.OTP_STORAGE_KEY);
    return true;
  }
}
