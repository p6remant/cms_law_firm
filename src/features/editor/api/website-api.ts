import {
  apiClient,
  API_BASE_URL,
  ApiError,
  getAccessToken,
  WEBSITE_ENDPOINTS,
} from '@/lib/api-client';
import type {
  CreateWebsiteRequest,
  UpdateWebsiteRequest,
  Website,
  WebsiteCreateResponse,
  WebsiteDetailResponse,
  WebsiteListResponse,
  WebsiteUpdateResponse,
} from '@/features/editor/types';

export async function listWebsites(): Promise<Website[]> {
  const response = await apiClient<WebsiteListResponse>(WEBSITE_ENDPOINTS.LIST, {
    method: 'GET',
  });
  return response.data;
}

export async function getWebsite(id: string): Promise<Website> {
  const response = await apiClient<WebsiteDetailResponse>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'GET',
  });
  return response.data;
}

export async function createWebsite(payload: CreateWebsiteRequest): Promise<Website> {
  const response = await apiClient<WebsiteCreateResponse>(WEBSITE_ENDPOINTS.LIST, {
    method: 'POST',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function updateWebsite(id: string, payload: UpdateWebsiteRequest): Promise<Website> {
  const response = await apiClient<WebsiteUpdateResponse>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'PUT',
    body: JSON.stringify(payload),
  });
  return response.data;
}

export async function patchWebsite(
  id: string,
  payload: Partial<UpdateWebsiteRequest>
): Promise<Website> {
  const response = await apiClient<WebsiteUpdateResponse>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });
  return response.data;
}

/**
 * deleteWebsite uses a manual fetch instead of apiClient because the DELETE endpoint
 * returns HTTP 204 No Content, and apiClient unconditionally calls response.json()
 * which would throw on an empty body.
 */
export async function deleteWebsite(id: string): Promise<void> {
  const token = getAccessToken();
  const response = await fetch(`${API_BASE_URL}${WEBSITE_ENDPOINTS.DETAIL(id)}`, {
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
