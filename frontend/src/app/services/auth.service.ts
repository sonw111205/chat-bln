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
  firstName: string;
  lastName: string;
  fullName: string;
  dob: string;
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

  public emailJsConfig = {
    serviceId: '',
    templateId: '',
    publicKey: ''
  };

  constructor(private http: HttpClient) {
    this.sanitizeLegacyPlaceholderAvatars();
  }

  private sanitizeLegacyPlaceholderAvatars(): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const profileRaw = localStorage.getItem(this.PROFILE_STORAGE_KEY);
      if (profileRaw && profileRaw.includes('api.dicebear.com')) {
        const parsed = JSON.parse(profileRaw);
        if (typeof parsed?.avatar === 'string' && parsed.avatar.includes('api.dicebear.com')) {
          parsed.avatar = '/avatars/default-avatar.svg';
          localStorage.setItem(this.PROFILE_STORAGE_KEY, JSON.stringify(parsed));
        }
      }
      const usersRaw = localStorage.getItem(this.USERS_STORAGE_KEY);
      if (usersRaw && usersRaw.includes('api.dicebear.com')) {
        const list = JSON.parse(usersRaw);
        if (Array.isArray(list)) {
          const cleaned = list.map(u => ({
            ...u,
            avatar: typeof u?.avatar === 'string' && u.avatar.includes('api.dicebear.com')
              ? '/avatars/default-avatar.svg'
              : (u?.avatar || '/avatars/default-avatar.svg')
          }));
          localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(cleaned));
        }
      }
    } catch {}
  }

  getUsers(): User[] {
    if (typeof localStorage === 'undefined') return [];
    try {
      const data = localStorage.getItem(this.USERS_STORAGE_KEY);
      return data ? JSON.parse(data) : [];
    } catch {
      return [];
    }
  }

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
      fullName,
      avatar: user.avatar || '/avatars/default-avatar.svg'
    };

    users.push(newUser);
    localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));

    return { success: true };
  }

  login(usernameOrEmail: string, password: string): { success: boolean; message?: string; user?: User } {
    const users = this.getUsers();
    const input = usernameOrEmail.trim().toLowerCase();

    const user = users.find(
      u => u.username.toLowerCase() === input || u.email.toLowerCase() === input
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

  getCurrentUser(): User | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const data = localStorage.getItem(this.PROFILE_STORAGE_KEY) || localStorage.getItem(this.CURRENT_USER_KEY);
      return data ? JSON.parse(data) : null;
    } catch {
      return null;
    }
  }

  setCurrentUser(user: User): void {
    if (typeof localStorage === 'undefined') return;
    localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify({
      username: user.username,
      fullName: user.fullName,
      firstName: user.firstName,
      lastName: user.lastName
    }));

    localStorage.setItem(this.PROFILE_STORAGE_KEY, JSON.stringify(user));
  }

  updateUserProfile(updated: Partial<User> & { username: string }): void {
    if (typeof localStorage === 'undefined') return;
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
        if (!exists && typeof localStorage !== 'undefined') {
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

  loginApi(username: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
      username: username.trim(),
      password
    }).pipe(
      tap(res => {
        if (typeof localStorage !== 'undefined') {
          localStorage.setItem(this.TOKEN_STORAGE_KEY, res.token);
        }
        const existingLocal = this.getUsers().find(
          u => u.username.toLowerCase() === res.username.toLowerCase()
        );
        const nameParts = (res.fullName || res.username).trim().split(/\s+/);
        const firstName = existingLocal?.firstName || nameParts[nameParts.length - 1] || res.username;
        const lastName = existingLocal?.lastName || nameParts.slice(0, -1).join(' ');
        const cleanAvatar = existingLocal?.avatar && !existingLocal.avatar.includes('api.dicebear.com')
          ? existingLocal.avatar
          : '/avatars/default-avatar.svg';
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
          avatar: cleanAvatar
        };
        this.setCurrentUser(mergedUser);
      })
    );
  }

  getToken(): string | null {
    if (typeof localStorage === 'undefined') return null;
    return localStorage.getItem(this.TOKEN_STORAGE_KEY);
  }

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
    if (typeof localStorage === 'undefined') return;
    localStorage.removeItem(this.TOKEN_STORAGE_KEY);
    localStorage.removeItem(this.CURRENT_USER_KEY);
    localStorage.removeItem(this.PROFILE_STORAGE_KEY);
  }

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

    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.setItem(this.OTP_STORAGE_KEY, JSON.stringify({
        email: targetEmail,
        otp,
        expiredAt: Date.now() + 5 * 60 * 1000
      }));
    }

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
              otp,
              message: `Mã OTP xác thực của bạn là: ${otp}`
            }
          })
        });

        if (response.ok) {
          return {
            success: true,
            isRealEmail: true,
            otp,
            message: `Mã xác nhận 6 chữ số đã được gửi tới hộp thư (${targetEmail}).`
          };
        }
      } catch {}
    }

    return {
      success: true,
      isRealEmail: false,
      otp,
      message: `Mã xác thực 6 chữ số cho ${targetEmail}: ${otp} (hiệu lực 5 phút).`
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
      if (typeof sessionStorage !== 'undefined') {
        sessionStorage.removeItem(this.OTP_STORAGE_KEY);
      }
      return { success: true };
    } catch (err: any) {
      return {
        success: false,
        message: err?.error?.message || 'Cập nhật mật khẩu thất bại. Vui lòng thử lại!'
      };
    }
  }

  verifyOtp(email: string, otp: string): { success: boolean; message?: string } {
    if (typeof sessionStorage === 'undefined') {
      return { success: false, message: 'Phiên xác thực không khả dụng.' };
    }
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

  resetPassword(email: string, newPassword: string): boolean {
    if (typeof localStorage === 'undefined') return false;
    const users = this.getUsers();
    const index = users.findIndex(u => u.email.toLowerCase() === email.trim().toLowerCase());
    if (index === -1) return false;

    users[index].password = newPassword;
    localStorage.setItem(this.USERS_STORAGE_KEY, JSON.stringify(users));
    if (typeof sessionStorage !== 'undefined') {
      sessionStorage.removeItem(this.OTP_STORAGE_KEY);
    }
    return true;
  }
}
