import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { AuthResponse, UserProfileResponse } from '../models/chat.models';

export interface User {
  id?: number;
  username: string;
  email?: string;
  password?: string;
  firstName?: string;
  lastName?: string;
  fullName: string;
  dob?: string;
  phone?: string;
  gender?: 'Nam' | 'Nữ' | 'Khác';
  bio?: string;
  avatar?: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly TOKEN_KEY = 'chat_bln_token';
  private readonly CURRENT_USER_KEY = 'chat_bln_current_user';
  private readonly OTP_STORAGE_KEY = 'chat_bln_pending_otp';

  constructor(private http: HttpClient) {}

  register(payload: { username: string; password: string; fullName: string }): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/register`, payload).pipe(
      tap(res => this.saveAuthSession(res))
    );
  }

  login(usernameOrEmail: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${environment.apiUrl}/auth/login`, {
      username: usernameOrEmail,
      password: password
    }).pipe(
      tap(res => this.saveAuthSession(res))
    );
  }

  getProfile(): Observable<UserProfileResponse> {
    return this.http.get<UserProfileResponse>(`${environment.apiUrl}/users/me`);
  }

  saveAuthSession(auth: AuthResponse): void {
    if (auth.token) {
      localStorage.setItem(this.TOKEN_KEY, auth.token);
    }
    const userProfile: User = {
      id: auth.id,
      username: auth.username,
      fullName: auth.fullName,
      avatar: `https://api.dicebear.com/7.x/avataaars/svg?seed=${auth.username}`
    };
    this.setCurrentUser(userProfile);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  getCurrentUser(): User | null {
    const raw = localStorage.getItem(this.CURRENT_USER_KEY);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  setCurrentUser(user: User): void {
    localStorage.setItem(this.CURRENT_USER_KEY, JSON.stringify(user));
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.CURRENT_USER_KEY);
    localStorage.removeItem(this.OTP_STORAGE_KEY);
  }

  sendPasswordResetOtp(email: string): Promise<{ success: boolean; isRealEmail: boolean; otp?: string; message?: string }> {
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpRecord = {
      email: email,
      otp: otp,
      expiredAt: Date.now() + 5 * 60 * 1000
    };
    sessionStorage.setItem(this.OTP_STORAGE_KEY, JSON.stringify(otpRecord));

    return Promise.resolve({
      success: true,
      isRealEmail: false,
      otp: otp,
      message: `Mã OTP xác thực đã được gửi tới ${email}.`
    });
  }

  verifyOtp(email: string, otp: string): { success: boolean; message?: string } {
    const stored = sessionStorage.getItem(this.OTP_STORAGE_KEY);
    if (!stored) {
      return { success: false, message: 'Mã xác nhận đã hết hạn hoặc chưa được tạo.' };
    }

    try {
      const record = JSON.parse(stored);
      if (record.email.toLowerCase() !== email.trim().toLowerCase()) {
        return { success: false, message: 'Email xác thực không khớp!' };
      }
      if (Date.now() > record.expiredAt) {
        sessionStorage.removeItem(this.OTP_STORAGE_KEY);
        return { success: false, message: 'Mã OTP đã hết hiệu lực.' };
      }
      if (record.otp !== otp.trim()) {
        return { success: false, message: 'Mã OTP không chính xác!' };
      }
      return { success: true };
    } catch {
      return { success: false, message: 'Lỗi xác minh mã OTP!' };
    }
  }

  resetPassword(_email: string, _newPassword: string): boolean {
    sessionStorage.removeItem(this.OTP_STORAGE_KEY);
    return true;
  }
}
