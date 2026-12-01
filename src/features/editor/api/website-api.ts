import {
  apiClient,
  API_BASE_URL,
  ApiError,
  getAccessToken,
  WEBSITE_ENDPOINTS,
} from '../../../lib/api-client.ts';
import type { CreateWebsiteRequest, Website, UpdateWebsiteRequest } from '../types.ts';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function unwrapData(response: unknown): unknown {
  return isRecord(response) && 'data' in response ? response.data : response;
}

function isWebsite(value: unknown): value is Website {
  return (
    isRecord(value) &&
    typeof value.id === 'string' &&
    value.id.trim().length > 0 &&
    typeof value.is_deleted === 'boolean' &&
    (value.deleted_at === null || typeof value.deleted_at === 'string') &&
    typeof value.created_at === 'string' &&
    'content' in value &&
    typeof value.status === 'string' &&
    typeof value.version === 'number' &&
    typeof value.updated_at === 'string' &&
    typeof value.firm === 'string' &&
    typeof value.created_by === 'string' &&
    (value.template === null || typeof value.template === 'string')
  );
}

function normalizeWebsiteStatus(status: string): string {
  const trimmed = status.trim();
  return trimmed ? trimmed.toUpperCase() : 'DRAFT';
}

function normalizeWebsitePayload<T extends { status?: string }>(
  payload: T,
  defaultToDraft = false
): T {
  if (typeof payload.status === 'string') {
    return {
      ...payload,
      status: normalizeWebsiteStatus(payload.status),
    };
  }
  if (defaultToDraft) {
    return {
      ...payload,
      status: 'DRAFT',
    };
  }
  return payload;
}

function parseWebsite(response: unknown): Website {
  const website = unwrapData(response);
  if (!isWebsite(website)) {
    throw new Error('Website API returned an invalid website response.');
  }
  return {
    ...website,
    status: normalizeWebsiteStatus(website.status),
  };
}

export async function listWebsites(): Promise<Website[]> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.LIST, {
    method: 'GET',
  });
  const websites = unwrapData(response);
  if (!Array.isArray(websites)) {
    throw new Error('Website API returned an invalid website list.');
  }
  return websites.map(parseWebsite);
}

export async function getWebsite(id: string): Promise<Website> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'GET',
  });
  return parseWebsite(response);
}

export async function createWebsite(payload: CreateWebsiteRequest): Promise<Website> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.LIST, {
    method: 'POST',
    body: JSON.stringify(normalizeWebsitePayload(payload, true)),
  });
  return parseWebsite(response);
}

export async function updateWebsite(id: string, payload: UpdateWebsiteRequest): Promise<Website> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'PUT',
    body: JSON.stringify(normalizeWebsitePayload(payload)),
  });
  return parseWebsite(response);
}

export async function patchWebsite(
  id: string,
  payload: Partial<UpdateWebsiteRequest>
): Promise<Website> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'PATCH',
    body: JSON.stringify(normalizeWebsitePayload(payload)),
  });
  return parseWebsite(response);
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
