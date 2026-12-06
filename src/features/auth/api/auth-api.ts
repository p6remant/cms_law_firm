import {
  API_BASE_URL,
  apiClient,
  AUTH_ENDPOINTS,
  clearAuthTokens,
  getRefreshToken,
  refreshAccessToken,
  setAuthTokens,
} from '@/lib/api-client';
import type {
  AdminUserProfile,
  ChangeAdminPasswordRequest,
  LoginRequest,
  LoginResponse,
  LogoutResponse,
  ProfileDetailResponse,
  ProfileMutationResponse,
  UpdateAdminProfileRequest,
  UpdateProfileInput,
} from '@/features/auth/types';

export const ADMIN_PROFILE_UPDATED_EVENT = 'cms:admin-profile-updated';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isAdminUserProfile(value: unknown): value is AdminUserProfile {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    typeof value.email === 'string' &&
    typeof value.full_name === 'string'
  );
}

export function notifyAdminProfileUpdated(profile: AdminUserProfile): void {
  if (typeof window === 'undefined' || typeof CustomEvent === 'undefined') {
    return;
  }

  window.dispatchEvent(
    new CustomEvent<AdminUserProfile>(ADMIN_PROFILE_UPDATED_EVENT, {
      detail: profile,
    })
  );
}

export function subscribeToAdminProfileUpdates(
  listener: (profile: AdminUserProfile) => void
): () => void {
  if (typeof window === 'undefined') {
    return () => {};
  }

  const handler = (event: Event) => {
    const customEvent = event as CustomEvent<AdminUserProfile>;
    if (isAdminUserProfile(customEvent.detail)) {
      listener(customEvent.detail);
    }
  };

  window.addEventListener(ADMIN_PROFILE_UPDATED_EVENT, handler);
  return () => {
    window.removeEventListener(ADMIN_PROFILE_UPDATED_EVENT, handler);
  };
}

export function resolveProfileImageUrl(profilePath?: string | null): string | null {
  if (typeof profilePath !== 'string') {
    return null;
  }

  const trimmed = profilePath.trim();
  if (!trimmed) {
    return null;
  }

  if (/^(?:https?:\/\/|data:|blob:)/i.test(trimmed)) {
    return trimmed;
  }

  if (trimmed.startsWith('//')) {
    return `https:${trimmed}`;
  }

  return trimmed.startsWith('/') ? `${API_BASE_URL}${trimmed}` : `${API_BASE_URL}/${trimmed}`;
}

export function extractAuthMutationMessage(
  response: ProfileMutationResponse,
  fallback: string
): string {
  if (typeof response === 'string') {
    const trimmed = response.trim();
    return trimmed && trimmed.toLowerCase() !== 'string' ? trimmed : fallback;
  }

  if (isRecord(response)) {
    for (const key of ['message', 'detail'] as const) {
      const candidate = response[key];
      if (typeof candidate === 'string') {
        const trimmed = candidate.trim();
        if (trimmed && trimmed.toLowerCase() !== 'string') {
          return trimmed;
        }
      }
    }
  }

  return fallback;
}

export function buildUpdateProfilePayload(
  values: UpdateProfileInput,
  currentProfile?: AdminUserProfile | null
): UpdateAdminProfileRequest {
  const payload: UpdateAdminProfileRequest = {
    full_name: values.full_name.trim(),
    phone: values.phone.trim(),
  };

  const trimmedGender = values.gender.trim();
  if (trimmedGender) {
    payload.gender = trimmedGender;
  } else if (currentProfile?.gender) {
    payload.gender = null;
  }

  return payload;
}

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
  const response = await apiClient<ProfileDetailResponse | AdminUserProfile>(
    AUTH_ENDPOINTS.PROFILE_DETAIL,
    {
      method: 'GET',
    }
  );

  const profile =
    isRecord(response) && 'data' in response && isAdminUserProfile(response.data)
      ? response.data
      : (response as AdminUserProfile);

  notifyAdminProfileUpdated(profile);
  return profile;
}

export async function updateAdminProfile(
  payload: UpdateAdminProfileRequest
): Promise<{ profile: AdminUserProfile; message: string }> {
  const response = await apiClient<ProfileMutationResponse>(AUTH_ENDPOINTS.PROFILE_UPDATE, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  const message = extractAuthMutationMessage(response, 'Profile updated successfully.');
  const embeddedProfile =
    isRecord(response) && isAdminUserProfile(response.data) ? response.data : null;

  if (embeddedProfile) {
    notifyAdminProfileUpdated(embeddedProfile);
    return { profile: embeddedProfile, message };
  }

  const profile = await fetchAdminProfile();
  return { profile, message };
}

export async function updateAdminProfileImage(
  file: File
): Promise<{ profile: AdminUserProfile; message: string }> {
  const formData = new FormData();
  formData.append('profile', file);

  const response = await apiClient<ProfileMutationResponse>(AUTH_ENDPOINTS.PROFILE_IMAGE, {
    method: 'PATCH',
    body: formData,
  });

  const message = extractAuthMutationMessage(response, 'Profile image updated successfully.');
  const embeddedProfile =
    isRecord(response) && isAdminUserProfile(response.data) ? response.data : null;

  if (embeddedProfile) {
    notifyAdminProfileUpdated(embeddedProfile);
    return { profile: embeddedProfile, message };
  }

  const profile = await fetchAdminProfile();
  return { profile, message };
}

export async function changeAdminPassword(
  payload: ChangeAdminPasswordRequest
): Promise<{ message: string }> {
  const response = await apiClient<ProfileMutationResponse>(AUTH_ENDPOINTS.PASSWORD_CHANGE, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  return {
    message: extractAuthMutationMessage(response, 'Password changed successfully.'),
  };
}
