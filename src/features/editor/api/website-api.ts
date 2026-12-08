import {
  apiClient,
  API_BASE_URL,
  ApiError,
  getAccessToken,
  WEBSITE_ENDPOINTS,
} from '../../../lib/api-client.ts';
import { publishWebsiteSchema } from '../schemas.ts';
import type {
  CreateWebsiteRequest,
  PublishWebsiteRequest,
  UpdateWebsiteRequest,
  Website,
} from '../types.ts';

const PRIMED_WEBSITE_TTL_MS = 45_000;
const primedWebsiteMap = new Map<string, { website: Website; expiresAt: number }>();

/**
 * Seeds a short-lived in-memory handoff cache so navigating from "Use template"
 * or "Edit website" into `/editor/$id` mounts `<Puck />` in 0ms without blocking
 * behind a second full-screen loading spinner while `GET /website/:id/` refreshes.
 */
export function primeWebsiteCache(website: Website): void {
  const id = website.id.trim();
  if (!id) {
    return;
  }
  primedWebsiteMap.set(id, {
    website,
    expiresAt: Date.now() + PRIMED_WEBSITE_TTL_MS,
  });
}

export function peekPrimedWebsite(id: string): Website | null {
  const trimmedId = id.trim();
  if (!trimmedId) {
    return null;
  }
  const entry = primedWebsiteMap.get(trimmedId);
  if (!entry) {
    return null;
  }
  if (Date.now() > entry.expiresAt) {
    primedWebsiteMap.delete(trimmedId);
    return null;
  }
  return entry.website;
}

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
  const parsed = parseWebsite(response);
  primeWebsiteCache(parsed);
  return parsed;
}

export async function createWebsite(payload: CreateWebsiteRequest): Promise<Website> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.LIST, {
    method: 'POST',
    body: JSON.stringify(normalizeWebsitePayload(payload, true)),
  });
  const parsed = parseWebsite(response);
  primeWebsiteCache(parsed);
  return parsed;
}

export async function updateWebsite(id: string, payload: UpdateWebsiteRequest): Promise<Website> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'PUT',
    body: JSON.stringify(normalizeWebsitePayload(payload)),
  });
  const parsed = parseWebsite(response);
  primeWebsiteCache(parsed);
  return parsed;
}

export async function patchWebsite(
  id: string,
  payload: Partial<UpdateWebsiteRequest>
): Promise<Website> {
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.DETAIL(id), {
    method: 'PATCH',
    body: JSON.stringify(normalizeWebsitePayload(payload)),
  });
  const parsed = parseWebsite(response);
  primeWebsiteCache(parsed);
  return parsed;
}

function parsePublishResponse(
  id: string,
  payload: PublishWebsiteRequest,
  response: unknown
): Website {
  const unwrapped = unwrapData(response);
  const candidate = isRecord(unwrapped) && 'website' in unwrapped ? unwrapped.website : unwrapped;

  if (isWebsite(candidate)) {
    return {
      ...candidate,
      status: normalizeWebsiteStatus(candidate.status),
    };
  }

  const record = isRecord(candidate) ? candidate : isRecord(unwrapped) ? unwrapped : {};
  const nowIso = new Date().toISOString();

  return {
    id: typeof record.id === 'string' && record.id.trim() ? record.id : id,
    is_deleted:
      typeof record.is_deleted === 'boolean' ? record.is_deleted : (payload.is_deleted ?? false),
    deleted_at:
      record.deleted_at === null || typeof record.deleted_at === 'string'
        ? record.deleted_at
        : (payload.deleted_at ?? null),
    created_at: typeof record.created_at === 'string' ? record.created_at : nowIso,
    content:
      'content' in record && isRecord(record.content) ? record.content : (payload.content ?? {}),
    status:
      typeof record.status === 'string' && record.status.trim()
        ? normalizeWebsiteStatus(record.status)
        : 'PUBLISHED',
    version: typeof record.version === 'number' ? record.version : (payload.version ?? 1),
    updated_at: typeof record.updated_at === 'string' ? record.updated_at : nowIso,
    firm: typeof record.firm === 'string' ? record.firm : '',
    created_by: typeof record.created_by === 'string' ? record.created_by : '',
    template:
      record.template === null || typeof record.template === 'string'
        ? record.template
        : (payload.template ?? null),
  };
}

export async function publishWebsite(
  id: string,
  payload: PublishWebsiteRequest = {}
): Promise<Website> {
  const trimmedId = id.trim();
  if (!trimmedId) {
    throw new Error('Website ID is required to publish a website.');
  }

  const validatedPayload = publishWebsiteSchema.parse(payload);
  const response = await apiClient<unknown>(WEBSITE_ENDPOINTS.PUBLISH(trimmedId), {
    method: 'POST',
    body: JSON.stringify(validatedPayload),
  });
  return parsePublishResponse(trimmedId, validatedPayload, response);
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
  primedWebsiteMap.delete(id.trim());
}
