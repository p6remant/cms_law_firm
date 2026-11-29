import {
  apiClient,
  AUTH_ENDPOINTS,
  clearAuthTokens,
  getRefreshToken,
  refreshAccessToken,
  setAuthTokens,
} from '@/lib/api-client';
import type {
  AdminUserProfile,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
  ProfileDetailResponse,
} from '@/features/auth/types';

export async function loginAdmin(credentials: LoginRequest): Promise<LoginResponse> {
  const response = await apiClient<LoginResponse>(AUTH_ENDPOINTS.LOGIN, {
    method: 'POST',
    body: JSON.stringify(credentials),
    skipAuth: true,
    skipAuthRefresh: true,
  });

  setAuthTokens({
    accessToken: response.data.access_token,
    refreshToken: response.data.refresh_token,
  });

  return response;
}

export async function logoutAdmin(): Promise<LogoutResponse | null> {
  const refreshToken = getRefreshToken() ?? 'string';

  try {
    return await apiClient<LogoutResponse>(AUTH_ENDPOINTS.LOGOUT, {
      method: 'POST',
      body: JSON.stringify(refreshToken),
      skipAuthRefresh: true,
    });
  } catch {
    return null;
  } finally {
    clearAuthTokens();
  }
}

export async function refreshAdminSession(): Promise<string | null> {
  return refreshAccessToken();
}

export async function fetchAdminProfile(): Promise<AdminUserProfile> {
  const response = await apiClient<ProfileDetailResponse>(AUTH_ENDPOINTS.PROFILE_DETAIL, {
    method: 'GET',
  });

  return response.data;
}
