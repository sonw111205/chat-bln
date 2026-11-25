import { Routes } from '@angular/router';

export const routes: Routes = [
  { path: '', redirectTo: 'login', pathMatch: 'full' },
  {
    path: 'login',
    title: 'Đăng nhập — Chat BLN',
    loadComponent: () => import('./components/login/login').then(m => m.LoginComponent)
  },
  {
    path: 'register',
    title: 'Tạo tài khoản — Chat BLN',
    loadComponent: () => import('./components/register/register').then(m => m.RegisterComponent)
  },
  {
    path: 'forgot-password',
    title: 'Khôi phục mật khẩu — Chat BLN',
    loadComponent: () => import('./components/forgot-password/forgot-password').then(m => m.ForgotPasswordComponent)
  },
  {
    path: 'chat',
    title: 'Tin nhắn — Chat BLN',
    loadComponent: () => import('./components/chat/chat').then(m => m.ChatComponent)
  },
  {
    path: 'join/:inviteCode',
    title: 'Tham gia nhóm — Chat BLN',
    loadComponent: () => import('./components/chat/chat').then(m => m.ChatComponent)
  },
  { path: '**', redirectTo: 'login' }
];
