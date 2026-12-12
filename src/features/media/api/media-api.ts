import { z } from 'zod';
import {
  apiClient,
  API_BASE_URL,
  ApiError,
  getAccessToken,
  MEDIA_ENDPOINTS,
} from '@/lib/api-client';
import type { MediaKind, MediaPage } from '../types';

const mediaItemSchema = z.object({
  id: z.string().min(1),
  is_deleted: z.boolean(),
  deleted_at: z.string().nullable().optional(),
  name: z.string().min(1),
  file: z.string().min(1),
  created_at: z.string(),
  updated_at: z.string(),
  firm: z.string(),
});

const mediaPageSchema = z.union([
  z.object({
    count: z.number().int().nonnegative(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    results: z.array(mediaItemSchema),
  }),
  z.object({
    total: z.number().int().nonnegative(),
    next: z.string().nullable(),
    previous: z.string().nullable(),
    data: z.array(mediaItemSchema),
  }),
]);

const IMAGE_EXTENSIONS = new Set([
  'avif',
  'bmp',
  'gif',
  'jpeg',
  'jpg',
  'png',
  'svg',
  'tif',
  'tiff',
  'webp',
]);
const VIDEO_EXTENSIONS = new Set(['m4v', 'mov', 'mp4', 'ogv', 'webm']);
const mediaListRequests = new Map<string, Promise<MediaPage>>();

export function getMediaKind(file: string): MediaKind | null {
  let pathname: string;
  try {
    pathname = new URL(file, API_BASE_URL).pathname;
  } catch {
    return null;
  }

  const extension = pathname.split('.').pop()?.toLowerCase();
  if (extension && IMAGE_EXTENSIONS.has(extension)) {
    return 'image';
  }
  if (extension && VIDEO_EXTENSIONS.has(extension)) {
    return 'video';
  }
  return null;
}

export function resolveMediaFileUrl(file: string): string | null {
  try {
    const url = new URL(file, API_BASE_URL);
    return url.protocol === 'http:' || url.protocol === 'https:' ? url.href : null;
  } catch {
    return null;
  }
}

/**
 * URL used to paint an image/video in the canvas or media UI. Absolute http(s),
 * blob and data URLs pass through; root-relative library paths are joined to
 * {@link API_BASE_URL} so `/media/...` loads from the API host.
 */
export function toDisplayMediaUrl(file: string | undefined | null): string {
  const trimmed = typeof file === 'string' ? file.trim() : '';
  if (!trimmed) return '';
  if (trimmed.startsWith('blob:') || trimmed.startsWith('data:') || /^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return resolveMediaFileUrl(trimmed) ?? trimmed;
}

function parseMediaPage(response: unknown): MediaPage {
  const parsed = mediaPageSchema.safeParse(response);
  if (!parsed.success) {
    throw new Error('Media API returned an invalid response.');
  }

  const page = parsed.data;
  const results = 'data' in page ? page.data : page.results;
  return {
    count: 'total' in page ? page.total : page.count,
    next: page.next,
    previous: page.previous,
    results: results.filter((item) => !item.is_deleted && getMediaKind(item.file) !== null),
  };
}

export function listMedia(search = ''): Promise<MediaPage> {
  const query = search.trim();
  const endpoint = query
    ? `${MEDIA_ENDPOINTS.LIST}?${new URLSearchParams({ search: query }).toString()}`
    : MEDIA_ENDPOINTS.LIST;
  const pendingRequest = mediaListRequests.get(endpoint);
  if (pendingRequest) {
    return pendingRequest;
  }

  const request = apiClient<unknown>(endpoint, { method: 'GET' })
    .then(parseMediaPage)
    .finally(() => {
      if (mediaListRequests.get(endpoint) === request) {
        mediaListRequests.delete(endpoint);
      }
    });
  mediaListRequests.set(endpoint, request);
  return request;
}

export async function listMediaPage(next: string): Promise<MediaPage> {
  let nextUrl: URL;
  try {
    nextUrl = new URL(next, API_BASE_URL);
  } catch {
    throw new Error('Media API returned an invalid next-page URL.');
  }

  if (nextUrl.origin !== new URL(API_BASE_URL).origin) {
    throw new Error('Media API returned a next-page URL on an unexpected host.');
  }

  const endpoint = `${nextUrl.pathname}${nextUrl.search}`;
  return parseMediaPage(await apiClient<unknown>(endpoint, { method: 'GET' }));
}

export async function uploadMedia(file: File): Promise<void> {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('name', file.name);
  formData.append('is_deleted', 'false');

  await apiClient<unknown>(MEDIA_ENDPOINTS.LIST, {
    method: 'POST',
    body: formData,
  });
}

export async function deleteMedia(id: string): Promise<void> {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}${MEDIA_ENDPOINTS.DETAIL(id)}`, {
    method: 'DELETE',
    headers: {
      accept: '*/*',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
  });

  if (!response.ok) {
    throw new ApiError(`Delete failed with status ${String(response.status)}`, response.status);
  }
}
