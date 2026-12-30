export type AuthMode = 'development' | 'api';

export interface AdminUser {
  id: string;
  email: string;
  name: string;
  role: 'admin';
}

export interface LoginPayload {
  email: string;
  password: string;
  rememberMe: boolean;
}

export interface ForgotPasswordPayload {
  email: string;
}

export interface ResetPasswordPayload {
  token: string;
  password: string;
  confirmPassword: string;
}

export interface AuthResponse<T = null> {
  success: boolean;
  message: string;
  data?: T;
  fieldErrors?: Record<string, string>;
  mode: AuthMode;
}

/**
 * Planned Express.js backend authentication endpoints.
 */
export const AUTH_ENDPOINTS = {
  LOGIN: '/api/auth/login',
  LOGOUT: '/api/auth/logout',
  FORGOT_PASSWORD: '/api/auth/forgot-password',
  RESET_PASSWORD: '/api/auth/reset-password',
  ME: '/api/auth/me',
} as const;

export const AUTH_ROUTES = {
  LOGIN: '/admin/login',
  FORGOT_PASSWORD: '/admin/forgot-password',
  RESET_PASSWORD: '/admin/reset-password',
  DASHBOARD: '/admin',
} as const;
