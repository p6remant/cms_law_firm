export interface CookieOptions {
  maxAgeSeconds?: number;
  path?: string;
  sameSite?: 'Strict' | 'Lax' | 'None';
  secure?: boolean;
}

const DEFAULT_MAX_AGE_SECONDS = Number(import.meta.env.VITE_COOKIE_MAX_AGE_SECONDS);

function isHttps(): boolean {
  return typeof window !== 'undefined' && window.location.protocol === 'https:';
}

/**
 * Extracts the `exp` timestamp (in seconds) from a JWT payload if present.
 */
export function getJwtMaxAgeSeconds(token: string): number | undefined {
  try {
    const parts = token.split('.');
    if (parts.length !== 3 || !parts[1]) {
      return undefined;
    }

    const base64 = parts[1].replace(/-/g, '+').replace(/_/g, '/');
    const jsonPayload = atob(base64);
    const parsed = JSON.parse(jsonPayload) as { exp?: unknown };

    if (typeof parsed.exp === 'number') {
      const nowSeconds = Math.floor(Date.now() / 1000);
      const remaining = parsed.exp - nowSeconds;
      return remaining > 0 ? remaining : undefined;
    }
  } catch {
    // Ignore malformed JWT payloads and fall back to default max-age
  }

  return undefined;
}

export function setSecureCookie(name: string, value: string, options?: CookieOptions): void {
  if (typeof document === 'undefined') {
    return;
  }

  const path = options?.path ?? '/';
  const sameSite = options?.sameSite ?? 'Strict';
  const secure = options?.secure ?? (sameSite === 'None' || isHttps());
  const maxAge = options?.maxAgeSeconds ?? DEFAULT_MAX_AGE_SECONDS;

  const attributes = [
    `${encodeURIComponent(name)}=${encodeURIComponent(value)}`,
    `Path=${path}`,
    `Max-Age=${String(maxAge)}`,
    `SameSite=${sameSite}`,
  ];

  if (secure) {
    attributes.push('Secure');
  }

  document.cookie = attributes.join('; ');
}

export function getCookie(name: string): string | null {
  if (typeof document === 'undefined' || !document.cookie) {
    return null;
  }

  const encodedName = `${encodeURIComponent(name)}=`;
  const cookies = document.cookie.split(';');

  for (const rawCookie of cookies) {
    const cookie = rawCookie.trim();
    if (cookie.startsWith(encodedName)) {
      return decodeURIComponent(cookie.slice(encodedName.length));
    }
  }

  return null;
}

export function removeCookie(name: string, path = '/'): void {
  if (typeof document === 'undefined') {
    return;
  }

  const attributes = [
    `${encodeURIComponent(name)}=`,
    `Path=${path}`,
    'Max-Age=0',
    'Expires=Thu, 01 Jan 1970 00:00:00 GMT',
    'SameSite=Strict',
  ];

  if (isHttps()) {
    attributes.push('Secure');
  }

  document.cookie = attributes.join('; ');
}
