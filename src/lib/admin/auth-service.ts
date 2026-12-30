import {
  AUTH_ENDPOINTS,
  AUTH_ROUTES,
  type AdminUser,
  type AuthMode,
  type AuthResponse,
  type ForgotPasswordPayload,
  type LoginPayload,
  type ResetPasswordPayload,
} from './auth-types';
import {
  validateConfirmPassword,
  validateEmail,
  validateLoginPassword,
  validateNewPassword,
} from './auth-validation';

const API_BASE_URL = (import.meta.env.PUBLIC_API_BASE_URL ?? '').replace(/\/$/, '');
const ACCESS_TOKEN_KEY = 'glowgel_admin_access_token';

function readSessionAccessToken(): string | null {
  try {
    return window.sessionStorage.getItem(ACCESS_TOKEN_KEY);
  } catch {
    return null;
  }
}

function writeSessionAccessToken(token: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(ACCESS_TOKEN_KEY, token);
    } else {
      window.sessionStorage.removeItem(ACCESS_TOKEN_KEY);
    }
  } catch {
    // The refresh cookie can still restore an API session.
  }
}

let accessToken: string | null = readSessionAccessToken();

export function getAdminAccessToken(): string | null {
  if (!accessToken) {
    accessToken = readSessionAccessToken();
  }
  return accessToken;
}

/**
 * Authentication service interface designed for future Express.js backend integration.
 *
 * Planned endpoints:
 *  - POST /api/admin/auth/login
 *  - POST /api/admin/auth/logout
 *  - POST /api/admin/auth/forgot-password
 *  - POST /api/admin/auth/reset-password
 *  - GET  /api/admin/auth/me
 */
export interface AdminAuthService {
  readonly mode: AuthMode;
  isRouteProtectionEnabled(): boolean;
  login(payload: LoginPayload): Promise<AuthResponse<{ user: AdminUser }>>;
  logout(): Promise<AuthResponse<null>>;
  forgotPassword(payload: ForgotPasswordPayload): Promise<AuthResponse<null>>;
  resetPassword(payload: ResetPasswordPayload): Promise<AuthResponse<null>>;
  getCurrentAdmin(): Promise<AuthResponse<{ user: AdminUser }>>;
}

const DEMO_LATENCY_MS = 550;

function wait(ms: number): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

/**
 * Development/demo implementation of AdminAuthService.
 * - Validates inputs on the client.
 * - Does not hardcode real credentials or store secrets in localStorage.
 * - Leaves dashboard routes accessible until backend authentication is enabled.
 */
class DevAdminAuthService implements AdminAuthService {
  readonly mode: AuthMode = API_BASE_URL ? 'api' : 'development';

  /**
   * Toggle to `true` (or switch to an API-backed service) once Express.js
   * session/cookie auth (`GET /api/admin/auth/me`) is live.
   */
  isRouteProtectionEnabled(): boolean {
    return this.mode === 'api';
  }

  async login(payload: LoginPayload): Promise<AuthResponse<{ user: AdminUser }>> {
    const emailError = validateEmail(payload.email);
    const passwordError = validateLoginPassword(payload.password);

    if (emailError || passwordError) {
      return {
        success: false,
        message: 'Please fix the highlighted fields before signing in.',
        fieldErrors: {
          ...(emailError ? { email: emailError } : {}),
          ...(passwordError ? { password: passwordError } : {}),
        },
        mode: this.mode,
      };
    }

    if (this.mode === 'api') {
      const res = await fetch(`${API_BASE_URL}${AUTH_ENDPOINTS.LOGIN}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ email: payload.email.trim(), password: payload.password }),
      });
      const json = await res.json() as {
        success?: boolean;
        message?: string;
        data?: { admin: AdminUser; accessToken: string };
      };
      if (!res.ok || !json.success || !json.data?.accessToken) {
        return {
          success: false,
          message: json.message ?? 'Unable to sign in.',
          mode: this.mode,
        };
      }
      accessToken = json.data.accessToken;
      writeSessionAccessToken(accessToken);
      return {
        success: true,
        message: json.message ?? 'Signed in successfully.',
        data: { user: { ...json.data.admin, role: 'admin' } },
        mode: this.mode,
      };
    }

    await wait(DEMO_LATENCY_MS);

    // Future backend integration:
    // const res = await fetch(AUTH_ENDPOINTS.LOGIN, {
    //   method: 'POST',
    //   headers: { 'Content-Type': 'application/json' },
    //   credentials: 'include',
    //   body: JSON.stringify(payload),
    // });

    const normalizedEmail = payload.email.trim().toLowerCase();

    return {
      success: true,
      message: `Development mode: signed in as ${normalizedEmail}. Redirecting to dashboard...`,
      data: {
        user: {
          id: 'dev-admin',
          email: normalizedEmail,
          name: 'Admin (Dev Preview)',
          role: 'admin',
        },
      },
      mode: this.mode,
    };
  }

  async logout(): Promise<AuthResponse<null>> {
    if (this.mode === 'api') {
      await fetch(`${API_BASE_URL}${AUTH_ENDPOINTS.LOGOUT}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: '{}',
      });
      accessToken = null;
      writeSessionAccessToken(null);
      return { success: true, message: 'Signed out successfully.', data: null, mode: this.mode };
    }
    await wait(250);

    // Future backend integration:
    // await fetch(AUTH_ENDPOINTS.LOGOUT, { method: 'POST', credentials: 'include' });

    return {
      success: true,
      message: 'Signed out of development preview session.',
      data: null,
      mode: this.mode,
    };
  }

  async forgotPassword(payload: ForgotPasswordPayload): Promise<AuthResponse<null>> {
    const emailError = validateEmail(payload.email);
    if (emailError) {
      return {
        success: false,
        message: 'Please enter a valid email address.',
        fieldErrors: { email: emailError },
        mode: this.mode,
      };
    }

    if (this.mode === 'api') {
      const res = await fetch(`${API_BASE_URL}${AUTH_ENDPOINTS.FORGOT_PASSWORD}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: payload.email.trim() }),
      });
      const json = await res.json() as { message?: string };
      return { success: res.ok, message: json.message ?? 'Password reset request processed.', data: null, mode: this.mode };
    }

    await wait(DEMO_LATENCY_MS);

    // Future backend integration:
    // await fetch(AUTH_ENDPOINTS.FORGOT_PASSWORD, { ... });

    return {
      success: true,
      message: `Development mode: if an admin account exists for ${payload.email.trim().toLowerCase()}, a password reset link would be sent via ${AUTH_ENDPOINTS.FORGOT_PASSWORD}.`,
      data: null,
      mode: this.mode,
    };
  }

  async resetPassword(payload: ResetPasswordPayload): Promise<AuthResponse<null>> {
    const passwordError = validateNewPassword(payload.password);
    const confirmError = validateConfirmPassword(
      payload.password,
      payload.confirmPassword
    );

    if (passwordError || confirmError) {
      return {
        success: false,
        message: 'Please resolve the password requirements below.',
        fieldErrors: {
          ...(passwordError ? { password: passwordError } : {}),
          ...(confirmError ? { confirmPassword: confirmError } : {}),
        },
        mode: this.mode,
      };
    }

    if (this.mode === 'api') {
      const res = await fetch(`${API_BASE_URL}${AUTH_ENDPOINTS.RESET_PASSWORD}`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ token: payload.token, newPassword: payload.password }),
      });
      const json = await res.json() as { message?: string };
      return { success: res.ok, message: json.message ?? 'Password reset processed.', data: null, mode: this.mode };
    }

    await wait(DEMO_LATENCY_MS);

    // Future backend integration:
    // await fetch(AUTH_ENDPOINTS.RESET_PASSWORD, { ... });

    return {
      success: true,
      message: `Development mode: password validation passed. Once ${AUTH_ENDPOINTS.RESET_PASSWORD} is connected, your password will be updated.`,
      data: null,
      mode: this.mode,
    };
  }

  async getCurrentAdmin(): Promise<AuthResponse<{ user: AdminUser }>> {
    if (this.mode === 'api') {
      if (!accessToken) accessToken = readSessionAccessToken();

      const getMe = async () => {
        if (!accessToken) return null;
        const response = await fetch(`${API_BASE_URL}${AUTH_ENDPOINTS.ME}`, {
          headers: { Authorization: `Bearer ${accessToken}` },
          credentials: 'include',
        });
        const body = await response.json() as { success?: boolean; message?: string; data?: { admin: AdminUser } };
        return { response, body };
      };

      let me = await getMe();

      if (!me || me.response.status === 401) {
        const refreshResponse = await fetch(`${API_BASE_URL}/api/auth/refresh`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          credentials: 'include',
          body: '{}',
        });
        const refreshBody = await refreshResponse.json() as {
          success?: boolean;
          data?: { admin: AdminUser; accessToken: string };
        };

        if (refreshResponse.ok && refreshBody.success && refreshBody.data?.accessToken) {
          accessToken = refreshBody.data.accessToken;
          writeSessionAccessToken(accessToken);
          me = await getMe();
        } else {
          accessToken = null;
          writeSessionAccessToken(null);
          me = null;
        }
      }

      if (!me?.response.ok || !me.body.success || !me.body.data?.admin) {
        accessToken = null;
        writeSessionAccessToken(null);
        return { success: false, message: me?.body.message ?? 'Authentication required.', mode: this.mode };
      }

      return {
        success: true,
        message: me.body.message ?? 'Authenticated.',
        data: { user: { ...me.body.data.admin, role: 'admin' } },
        mode: this.mode,
      };
    }
    // Future backend integration:
    // const res = await fetch(AUTH_ENDPOINTS.ME, { credentials: 'include' });
    return {
      success: false,
      message: 'Backend authentication is not connected yet.',
      mode: this.mode,
    };
  }
}

export const authService: AdminAuthService = new DevAdminAuthService();

/**
 * Builds the login URL preserving the intended admin destination for post-login redirect.
 */
export function buildLoginRedirectUrl(currentPathname: string): string {
  if (!currentPathname || currentPathname === AUTH_ROUTES.LOGIN) {
    return AUTH_ROUTES.LOGIN;
  }
  const params = new URLSearchParams({ redirect: currentPathname });
  return `${AUTH_ROUTES.LOGIN}?${params.toString()}`;
}

/**
 * Client-side route protection guard for `/admin/*` dashboard pages.
 * In development mode (`isRouteProtectionEnabled() === false`), existing dashboard
 * routes remain directly accessible so previewing is uninterrupted.
 * Once backend authentication is enabled, unauthenticated requests redirect to `/admin/login`.
 */
export async function guardAdminRoute(): Promise<void> {
  if (!authService.isRouteProtectionEnabled()) {
    return;
  }

  const session = await authService.getCurrentAdmin();
  if (!session.success || !session.data?.user) {
    const target = buildLoginRedirectUrl(window.location.pathname);
    window.location.replace(target);
  }
}
