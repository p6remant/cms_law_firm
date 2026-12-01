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

const LEGACY_TEMPLATE_UNSPLASH_URLS = new Set([
  'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1600&q=80',
  'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=800&q=80',
]);

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function sanitizeTemplateNodeList(
  nodes: unknown[],
  zones: Record<string, unknown> | undefined
): void {
  for (const node of nodes) {
    if (!isRecord(node) || !isRecord(node.props)) {
      continue;
    }

    const nodeType = typeof node.type === 'string' ? node.type : '';
    const props = node.props;
    const nodeId = typeof props.id === 'string' ? props.id : '';
    const slotContent = Array.isArray(props.content) ? props.content : undefined;
    const zoneContent =
      nodeId && zones && Array.isArray(zones[`${nodeId}:content`])
        ? (zones[`${nodeId}:content`] as unknown[])
        : undefined;
    const hasChildren =
      (slotContent !== undefined && slotContent.length > 0) ||
      (zoneContent !== undefined && zoneContent.length > 0);

    if (nodeType === 'TextNode' && hasChildren && props.text === 'Text') {
      delete props.text;
    }

    if (nodeType === 'LinkNode' && hasChildren && props.text === 'Link') {
      delete props.text;
    }

    if (
      nodeType === 'ImageNode' &&
      typeof props.src === 'string' &&
      LEGACY_TEMPLATE_UNSPLASH_URLS.has(props.src)
    ) {
      props.src = '/images/banner.jpeg';
    }

    if (slotContent) {
      sanitizeTemplateNodeList(slotContent, zones);
    }
  }
}

function sanitizeTemplatePageDataInPlace(pageData: Record<string, unknown>): void {
  const zones = isRecord(pageData.zones) ? pageData.zones : undefined;
  if (Array.isArray(pageData.content)) {
    sanitizeTemplateNodeList(pageData.content, zones);
  }
  if (zones) {
    for (const zoneList of Object.values(zones)) {
      if (Array.isArray(zoneList)) {
        sanitizeTemplateNodeList(zoneList, zones);
      }
    }
  }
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
export function getWebsiteTitle(website: Pick<Website, 'content'>, fallback = 'Untitled'): string {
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
      sanitizeTemplatePageDataInPlace(content);
      return content as PuckPageData;
    }
  }

  return fallback;
}
