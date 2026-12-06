import { getCookie, getJwtMaxAgeSeconds, removeCookie, setSecureCookie } from '@/lib/cookies';

interface RefreshEndpointPayload {
  data?: {
    access_token?: string;
    refresh_token?: string;
  };
}

export const API_BASE_URL = (
  (import.meta.env.VITE_API_BASE_URL as string | undefined) ??
  'https://legalfirm.pythonanywhere.com'
).replace(/\/+$/, '');

export const AUTH_COOKIE_KEYS = {
  ACCESS_TOKEN: 'cms_access_token',
  REFRESH_TOKEN: 'cms_refresh_token',
} as const;

export const AUTH_ENDPOINTS = {
  LOGIN: '/api/v1.1/admin_user/accounts/auth/login/',
  LOGOUT: '/api/v1.1/admin_user/accounts/auth/logout/',
  REFRESH: '/api/v1.1/admin_user/accounts/auth/refresh/',
  PASSWORD_CHANGE: '/api/v1.1/admin_user/accounts/auth/password-change/',
  PROFILE_DETAIL: '/api/v1.1/admin_user/accounts/profile/detail/',
  PROFILE_UPDATE: '/api/v1.1/admin_user/accounts/profile/update/',
  PROFILE_IMAGE: '/api/v1.1/admin_user/accounts/profile/profile-image/',
} as const;

export const WEBSITE_ENDPOINTS = {
  LIST: '/api/v1.1/admin_user/website/website/',
  DETAIL: (id: string) => `/api/v1.1/admin_user/website/website/${id}/`,
  PUBLISH: (id: string) => `/api/v1.1/admin_user/website/website/${id}/publish/`,
} as const;

export const INQUIRY_ENDPOINTS = {
  LIST: '/api/v1.1/admin_user/accounts/contact-us/',
  DETAIL: (id: number) => `/api/v1.1/admin_user/accounts/contact-us/${String(id)}/`,
} as const;

/**
 * Dummy/placeholder public form submission endpoints for published websites.
 *
 * TODO: Replace these placeholder paths with finalized backend public contact
 * and newsletter subscription routes when available.
 *
 * Callers must send `POST` requests with the `X-Website: <websiteId>` header
 * and omit CMS admin `Authorization` headers.
 */
export const PUBLIC_FORM_ENDPOINTS = {
  CONTACT: '/api/v1.1/public_user/contact-us/',
  // TODO: Replace dummy endpoint once backend public subscribe route is finalized.
  SUBSCRIBE: '/api/v1.1/public/forms/subscribe/',
} as const;

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function getAccessToken(): string | null {
  return getCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN);
}

export function getRefreshToken(): string | null {
  return getCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN);
}

export function setAuthTokens(params: { accessToken: string; refreshToken?: string }): void {
  const accessMaxAge = getJwtMaxAgeSeconds(params.accessToken);
  setSecureCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN, params.accessToken, {
    maxAgeSeconds: accessMaxAge,
  });

  if (params.refreshToken) {
    const refreshMaxAge = getJwtMaxAgeSeconds(params.refreshToken);
    setSecureCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN, params.refreshToken, {
      maxAgeSeconds: refreshMaxAge,
    });
  }
}

export function clearAuthTokens(): void {
  removeCookie(AUTH_COOKIE_KEYS.ACCESS_TOKEN);
  removeCookie(AUTH_COOKIE_KEYS.REFRESH_TOKEN);
}

export function isAuthenticated(): boolean {
  return Boolean(getAccessToken());
}

let activeRefreshPromise: Promise<string | null> | null = null;

function extractFirstErrorString(value: unknown, depth = 0): string | null {
  if (depth > 3 || value === null || value === undefined) {
    return null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed.length > 0 ? trimmed : null;
  }

  if (Array.isArray(value)) {
    for (const item of value) {
      const extracted = extractFirstErrorString(item, depth + 1);
      if (extracted) {
        return extracted;
      }
    }
    return null;
  }

  if (typeof value === 'object') {
    const record = value as Record<string, unknown>;
    for (const priorityKey of ['message', 'detail', 'error', 'non_field_errors', 'errors']) {
      if (priorityKey in record) {
        const extracted = extractFirstErrorString(record[priorityKey], depth + 1);
        if (extracted) {
          return extracted;
        }
      }
    }

    for (const [key, fieldValue] of Object.entries(record)) {
      const extracted = extractFirstErrorString(fieldValue, depth + 1);
      if (extracted) {
        const humanKey = key.replace(/_/g, ' ').trim();
        return humanKey && depth === 0 ? `${humanKey}: ${extracted}` : extracted;
      }
    }
  }

  return null;
}

async function parseErrorMessage(response: Response): Promise<string> {
  try {
    const payload: unknown = await response.json();
    const extracted = extractFirstErrorString(payload);
    if (extracted) {
      return extracted;
    }
  } catch {
    // Ignore non-JSON error responses
  }

  return `Request failed with status ${String(response.status)}`;
}

export async function refreshAccessToken(): Promise<string | null> {
  if (activeRefreshPromise) {
    return activeRefreshPromise;
  }

  activeRefreshPromise = (async () => {
    const currentAccessToken = getAccessToken();
    const currentRefreshToken = getRefreshToken() ?? 'string';

    const headers = new Headers({
      accept: '*/*',
      'Content-Type': 'application/json',
    });

    if (currentAccessToken) {
      headers.set('Authorization', `Bearer ${currentAccessToken}`);
    }

    try {
      const response = await fetch(`${API_BASE_URL}${AUTH_ENDPOINTS.REFRESH}`, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          refresh_token: currentRefreshToken,
        }),
      });

      if (!response.ok) {
        clearAuthTokens();
        return null;
      }

      const result = (await response.json()) as RefreshEndpointPayload;
      const newAccessToken = result.data?.access_token;

      if (!newAccessToken) {
        clearAuthTokens();
        return null;
      }

      setAuthTokens({
        accessToken: newAccessToken,
        refreshToken: result.data?.refresh_token,
      });

      return newAccessToken;
    } catch {
      clearAuthTokens();
      return null;
    } finally {
      activeRefreshPromise = null;
    }
  })();

  return activeRefreshPromise;
}

export interface ApiRequestOptions extends RequestInit {
  skipAuth?: boolean;
  skipAuthRefresh?: boolean;
}

export async function apiClient<T>(endpoint: string, options?: ApiRequestOptions): Promise<T> {
  const { skipAuth = false, skipAuthRefresh = false, ...fetchOptions } = options ?? {};

  const buildHeaders = (tokenOverride?: string | null): Headers => {
    const headers = new Headers(fetchOptions.headers);
    if (!headers.has('accept')) {
      headers.set('accept', '*/*');
    }
    const isFormDataBody = typeof FormData !== 'undefined' && fetchOptions.body instanceof FormData;
    if (!headers.has('Content-Type') && fetchOptions.body !== undefined && !isFormDataBody) {
      headers.set('Content-Type', 'application/json');
    }

    if (!skipAuth) {
      const token = tokenOverride ?? getAccessToken();
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }

    return headers;
  };

  let response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...fetchOptions,
    headers: buildHeaders(),
  });

  if (response.status === 401 && !skipAuth && !skipAuthRefresh) {
    const refreshedToken = await refreshAccessToken();
    if (refreshedToken) {
      response = await fetch(`${API_BASE_URL}${endpoint}`, {
        ...fetchOptions,
        headers: buildHeaders(refreshedToken),
      });
    }
  }

  if (!response.ok) {
    const message = await parseErrorMessage(response);
    throw new ApiError(message, response.status);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  const rawBody = await response.text();
  if (!rawBody.trim()) {
    return undefined as T;
  }

  try {
    return JSON.parse(rawBody) as T;
  } catch {
    return rawBody as unknown as T;
  }
}
