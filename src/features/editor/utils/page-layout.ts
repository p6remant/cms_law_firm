import type { CSSProperties } from 'react';
import type { PageContentWidth } from '@/features/editor/types';

export const DEFAULT_PAGE_CONTENT_WIDTH: PageContentWidth = 'full';

/**
 * Widths are stored as CSS custom properties on the page root and consumed by
 * `.cms-page-container`. New pages start at `full`, so a fresh page fills the
 * viewport until the author narrows it. Supplied templates keep their authored
 * column by pinning `standard` in `parseEditorTemplate`.
 *
 * The column is always centred: narrowing a page never moves it to one side,
 * which keeps the control to a single decision.
 */
export const PAGE_CONTENT_MAX_WIDTH: Record<PageContentWidth, string> = {
  narrow: '48rem',
  standard: '80rem',
  wide: '96rem',
  full: 'none',
};

export const PAGE_CONTENT_WIDTH_OPTIONS: { label: string; value: PageContentWidth }[] = [
  { label: 'Narrow (768 px)', value: 'narrow' },
  { label: 'Standard (1280 px)', value: 'standard' },
  { label: 'Wide (1536 px)', value: 'wide' },
  { label: 'Full width', value: 'full' },
];

export function normalizePageContentWidth(value: unknown): PageContentWidth {
  return value === 'narrow' || value === 'wide' || value === 'full' || value === 'standard'
    ? value
    : DEFAULT_PAGE_CONTENT_WIDTH;
}

export type PageContentStyle = CSSProperties & {
  '--page-content-max-width': string;
};

/**
 * Resolves the page root props into the CSS variable that `.cms-page-container`
 * reads. Unknown or missing values fall back to the previous defaults.
 */
export function resolvePageContentStyle(props: { contentWidth?: unknown }): PageContentStyle {
  const width = normalizePageContentWidth(props.contentWidth);

  return {
    '--page-content-max-width': PAGE_CONTENT_MAX_WIDTH[width],
  };
}

/**
 * Max-width utilities that mark a template node as the page's content shell.
 * Inner caps such as `max-w-2xl` or `max-w-[270px]` are left untouched.
 */
const PAGE_SHELL_MAX_WIDTH = /^(?:max-w-7xl|max-w-\[1200px\])$/;

/** Horizontal padding utilities. The page container supplies its own gutter. */
const HORIZONTAL_PADDING = /^(?:(?:sm|md|lg|xl|2xl):)?px-(?:\d+|\[[^\]]+\])$/;

const PAGE_SHELL_CLASS = 'cms-page-container';

/**
 * Maps a template-authored container class onto the page container.
 *
 * Templates hardcode their content column (`mx-auto max-w-7xl px-6 …` or
 * `max-w-[1200px] mx-auto px-4 …`). Those wrappers never read the page width
 * variables, so the page-level controls looked dead on template sites. Any
 * class that centres itself and caps at a shell width is rewritten to
 * `.cms-page-container`; `mx-auto`, the shell cap and the horizontal padding are
 * dropped because the container owns them, and every other utility (position,
 * z-index, vertical padding, flex) is preserved.
 */
export function resolvePageContainerClass(container?: string | null): string {
  const trimmed = typeof container === 'string' ? container.trim() : '';
  if (!trimmed) {
    return PAGE_SHELL_CLASS;
  }

  const tokens = trimmed.split(/\s+/).filter(Boolean);
  const isPageShell =
    tokens.includes('mx-auto') && tokens.some((token) => PAGE_SHELL_MAX_WIDTH.test(token));

  if (!isPageShell) {
    return trimmed;
  }

  const remaining = tokens.filter(
    (token) =>
      token !== 'mx-auto' && !PAGE_SHELL_MAX_WIDTH.test(token) && !HORIZONTAL_PADDING.test(token)
  );

  return [PAGE_SHELL_CLASS, ...remaining].join(' ');
}
