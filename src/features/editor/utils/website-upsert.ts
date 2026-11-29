import { createWebsite, patchWebsite } from '../api/website-api.ts';
import type {
  CreateWebsiteRequest,
  PuckPageData,
  UpdateWebsiteRequest,
  Website,
} from '../types.ts';
import { DEFAULT_PAGE_DATA } from './editor-storage.ts';

export type SaveStatus = 'saved' | 'unsaved' | 'saving';

interface WebsiteContentRootShape {
  root?: {
    props?: {
      title?: unknown;
    };
  };
}

/**
 * Persists a website by creating a new record (POST) when no ID exists,
 * or patching the existing record (PATCH) when a non-empty ID is provided.
 */
export async function upsertWebsite(
  websiteId: string | null | undefined,
  payload: CreateWebsiteRequest | UpdateWebsiteRequest
): Promise<Website> {
  const id = websiteId?.trim() ?? '';
  if (!id) {
    const created = await createWebsite(payload);
    return created;
  }

  const patched = await patchWebsite(id, payload);
  return patched;
}

/**
 * Safely extracts and trims `content.root.props.title` from a website object,
 * falling back to `fallback` when missing, non-string, or blank.
 */
export function getWebsiteTitle(
  website: Pick<Website, 'content'>,
  fallback = 'Untitled Website'
): string {
  const content: unknown = website.content;
  if (!content || typeof content !== 'object' || Array.isArray(content)) {
    return fallback;
  }

  const root = (content as WebsiteContentRootShape).root;
  const title = root?.props?.title;
  if (typeof title === 'string' && title.trim().length > 0) {
    return title.trim();
  }

  return fallback;
}

/**
 * Validates and normalizes unknown API website content into valid PuckPageData,
 * returning `fallback` when the value is missing or malformed.
 */
export function normalizeWebsiteContent(
  content: unknown,
  fallback: PuckPageData = DEFAULT_PAGE_DATA
): PuckPageData {
  if (content && typeof content === 'object' && !Array.isArray(content)) {
    const candidate = content as { root?: unknown; content?: unknown };
    if (
      'root' in content &&
      'content' in content &&
      candidate.root !== null &&
      typeof candidate.root === 'object' &&
      !Array.isArray(candidate.root) &&
      Array.isArray(candidate.content)
    ) {
      return content as PuckPageData;
    }
  }

  return fallback;
}
