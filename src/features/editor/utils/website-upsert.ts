import { createWebsite, patchWebsite } from '../api/website-api.ts';
import type {
  CreateWebsiteRequest,
  PuckPageData,
  UpdateWebsiteRequest,
  Website,
} from '../types.ts';
import { DEFAULT_PAGE_DATA } from './editor-storage.ts';
import { migrateLegacyFaqData } from './faq-utils.ts';
import { migrateLegacyHeroSliderData } from './hero-slider-utils.ts';
import { omitDefaultPropsFromPageData } from './omit-default-props.ts';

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
 * Safely extracts and trims the website title, checking top-level `name` first
 * and falling back to `content.root.props.title`, then `fallback` when missing or blank.
 */
export function getWebsiteTitle(
  website: Pick<Website, 'content'> & { name?: string | null },
  fallback = 'Untitled'
): string {
  if (typeof website.name === 'string' && website.name.trim().length > 0) {
    return website.name.trim();
  }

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
 * Formats an ISO timestamp into a concise CMS-style relative or short date label
 * (e.g., "just now", "12m ago", "today", "yesterday", "Dec 1", or "Dec 1, 2025").
 */
export function formatUpdatedDate(isoDate: string, now: Date = new Date()): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) {
    return 'recently';
  }

  const isSameDay = (a: Date, b: Date) =>
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate();

  if (isSameDay(date, now)) {
    const diffMs = now.getTime() - date.getTime();
    if (diffMs >= 0 && diffMs < 60_000) {
      return 'just now';
    }
    if (diffMs >= 0 && diffMs < 3_600_000) {
      return `${String(Math.floor(diffMs / 60_000))}m ago`;
    }
    return 'today';
  }

  const yesterday = new Date(now.getFullYear(), now.getMonth(), now.getDate() - 1);
  if (isSameDay(date, yesterday)) {
    return 'yesterday';
  }

  if (date.getFullYear() === now.getFullYear()) {
    return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
  }

  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
}

/**
 * Returns a normalized copy of `content` with `root.props.title` updated to `nextTitle`.
 */
export function buildRenamedWebsiteContent(content: unknown, nextTitle: string): PuckPageData {
  const normalized = normalizeWebsiteContent(content);
  const trimmedTitle = nextTitle.trim();
  const currentProps = normalized.root.props ?? {};

  return {
    ...normalized,
    root: {
      ...normalized.root,
      props: {
        ...currentProps,
        title: trimmedTitle,
      },
    },
  };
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
      // Saved FAQ presets used the removed FaqList/FaqItem blocks; convert them
      // to the Accordion block before anything renders or edits the page.
      // Flat Design-tab HeroSlider nodes become Section + Carousel trees.
      return migrateLegacyHeroSliderData(migrateLegacyFaqData(content as PuckPageData));
    }
  }

  return fallback;
}

/**
 * Prepares page data for persistence: run legacy migrations, then drop props that
 * equal render-time defaults so saved payloads stay lean without changing output.
 */
export function prepareWebsiteContentForSave(content: unknown): PuckPageData {
  return omitDefaultPropsFromPageData(normalizeWebsiteContent(content));
}
