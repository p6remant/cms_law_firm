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
    (!('name' in value) || value.name === null || typeof value.name === 'string') &&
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

function extractContentTitle(content: Record<string, unknown>): string | undefined {
  const root = isRecord(content.root) ? content.root : null;
  const props = root && isRecord(root.props) ? root.props : null;
  if (props && typeof props.title === 'string') {
    return props.title.trim();
  }
  return undefined;
}

function withContentTitle(
  content: Record<string, unknown>,
  title: string
): Record<string, unknown> {
  const existingRoot = isRecord(content.root) ? content.root : {};
  const existingProps = isRecord(existingRoot.props) ? existingRoot.props : {};
  if (existingProps.title === title) {
    return content;
  }
  return {
    ...content,
    root: {
      ...existingRoot,
      props: {
        ...existingProps,
        title,
      },
    },
  };
}

function normalizeWebsitePayload<T extends { name?: string; status?: string; content?: unknown }>(
  payload: T,
  defaultToDraft = false
): T {
  const nextPayload: Record<string, unknown> = { ...payload };

  if (typeof payload.status === 'string') {
    nextPayload.status = normalizeWebsiteStatus(payload.status);
  } else if (defaultToDraft) {
    nextPayload.status = 'DRAFT';
  }

  const explicitName = typeof payload.name === 'string' ? payload.name.trim() : undefined;
  const contentRecord = isRecord(payload.content) ? payload.content : null;
  const contentTitle = contentRecord ? extractContentTitle(contentRecord) : undefined;
  const resolvedTitle = explicitName !== undefined ? explicitName : contentTitle;

  if (resolvedTitle !== undefined) {
    nextPayload.name = resolvedTitle;
    if (contentRecord) {
      nextPayload.content = withContentTitle(contentRecord, resolvedTitle);
    }
  }

  return nextPayload as T;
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
    name:
      record.name === null || typeof record.name === 'string'
        ? record.name
        : (payload.name ?? null),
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

  const validatedPayload = normalizeWebsitePayload(publishWebsiteSchema.parse(payload));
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
}
