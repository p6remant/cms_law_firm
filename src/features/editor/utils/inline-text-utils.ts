import type { TextProps } from '@/features/editor/types';

export const MIN_FONT_SIZE_PX = 8;
export const MAX_FONT_SIZE_PX = 200;
export const FONT_SIZE_PX_PRESETS = [
  8, 10, 12, 14, 16, 18, 20, 24, 28, 32, 36, 48, 64, 72,
] as const;

export interface DocumentLike {
  addEventListener(
    type: string,
    listener: (event: Event) => void,
    options?: boolean | AddEventListenerOptions
  ): void;
  removeEventListener(
    type: string,
    listener: (event: Event) => void,
    options?: boolean | EventListenerOptions
  ): void;
  defaultView?: {
    parent?: {
      document?: DocumentLike | null;
    } | null;
  } | null;
}

export interface ElementLike {
  closest?(selector: string): ElementLike | null;
  contains?(other: unknown): boolean;
  ownerDocument?: DocumentLike | null;
  parentElement?: ElementLike | null;
}

export interface DblClickEventLike {
  type?: string;
  target?: unknown;
}

const DANGEROUS_TAG_NAMES =
  'script|style|iframe|object|embed|svg|math|form|input|textarea|button|meta|base|link';
const DANGEROUS_PAIRED_TAGS_RE = new RegExp(
  `<(?:${DANGEROUS_TAG_NAMES})\\b[^>]*>[\\s\\S]*?<\\/(?:${DANGEROUS_TAG_NAMES})\\s*>`,
  'gi'
);
const DANGEROUS_STANDALONE_TAGS_RE = new RegExp(`<\\/?(?:${DANGEROUS_TAG_NAMES})\\b[^>]*>`, 'gi');
const INLINE_EVENT_ATTR_RE =
  /(?:\s+|\/)(?:on[a-z]+|srcdoc|formaction)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi;

const OBFUSCATED_JS_SCHEME = 'j\\s*a\\s*v\\s*a\\s*s\\s*c\\s*r\\s*i\\s*p\\s*t\\s*:';
const OBFUSCATED_VBS_SCHEME = 'v\\s*b\\s*s\\s*c\\s*r\\s*i\\s*p\\s*t\\s*:';
const OBFUSCATED_DATA_SCHEME =
  'd\\s*a\\s*t\\s*a\\s*:\\s*(?:text\\s*/\\s*html|image\\s*/\\s*svg\\s*\\+\\s*xml)';
const DANGEROUS_SCHEME_BODY = `(?:${OBFUSCATED_JS_SCHEME}|${OBFUSCATED_VBS_SCHEME}|${OBFUSCATED_DATA_SCHEME})`;

const DANGEROUS_URL_ATTR_RE = new RegExp(
  `\\b(href|src)\\s*=\\s*(?:"\\s*${DANGEROUS_SCHEME_BODY}[^"]*"|'\\s*${DANGEROUS_SCHEME_BODY}[^']*'|\\s*${DANGEROUS_SCHEME_BODY}[^\\s>]*)`,
  'gi'
);
const DANGEROUS_SCHEME_RE = new RegExp(DANGEROUS_SCHEME_BODY, 'gi');
const CSS_EXPRESSION_RE = /expression\s*\([^)]*\)/gi;
const CSS_DANGEROUS_URL_RE = new RegExp(
  `url\\s*\\(\\s*['"]?\\s*${DANGEROUS_SCHEME_BODY}[^)]*\\)`,
  'gi'
);
const HTML_TAG_RE =
  /<\/?[a-z][a-z0-9-]*(?:\s+[a-z][a-z0-9:-]*\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+))*\s*\/?>/i;

function stripDisallowedControlChars(value: string): string {
  let result = '';
  for (let i = 0; i < value.length; i += 1) {
    const code = value.charCodeAt(i);
    // Keep tab (9), LF (10), CR (13); strip other ASCII control characters (0-31, 127)
    if ((code < 32 && code !== 9 && code !== 10 && code !== 13) || code === 127) {
      continue;
    }
    result += value.charAt(i);
  }
  return result;
}

/**
 * Strips executable tags, inline event handlers, dangerous attributes, CSS
 * expression/url(javascript:) payloads, and dangerous URI schemes while
 * preserving safe inline rich text formatting markup.
 */
export function sanitizeInlineHtml(html: string): string {
  if (typeof html !== 'string' || !html) {
    return '';
  }

  return stripDisallowedControlChars(html)
    .replace(DANGEROUS_PAIRED_TAGS_RE, '')
    .replace(DANGEROUS_STANDALONE_TAGS_RE, '')
    .replace(INLINE_EVENT_ATTR_RE, '')
    .replace(DANGEROUS_URL_ATTR_RE, '$1=""')
    .replace(CSS_EXPRESSION_RE, '')
    .replace(CSS_DANGEROUS_URL_RE, '')
    .replace(DANGEROUS_SCHEME_RE, '');
}

/**
 * Removes editor-specific noise (Word/Google Docs markup, comments, classes,
 * ids, mso-* style declarations, document wrappers) from pasted HTML before
 * running the standard inline sanitizer.
 */
export function sanitizePastedHtml(html: string): string {
  if (typeof html !== 'string' || !html) {
    return '';
  }

  const withoutDocumentWrappers = html
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/<(?:o:p|xml)\b[^>]*>[\s\S]*?<\/(?:o:p|xml)\s*>/gi, '')
    .replace(/<\/?(?:html|head|body)\b[^>]*>/gi, '')
    .replace(/<(?:meta|link|style|title)\b[^>]*>[\s\S]*?<\/(?:meta|link|style|title)\s*>/gi, '')
    .replace(/<(?:meta|link|style|title)\b[^>]*\/?>/gi, '');

  const withoutMsoStyles = withoutDocumentWrappers.replace(
    /\sstyle\s*=\s*(?:"([^"]*)"|'([^']*)')/gi,
    (_match, doubleQuoted: string | undefined, singleQuoted: string | undefined) => {
      const declarations = (doubleQuoted ?? singleQuoted ?? '')
        .split(';')
        .map((declaration) => declaration.trim())
        .filter((declaration) => declaration.length > 0 && !/^mso-/i.test(declaration));
      return declarations.length > 0 ? ` style="${declarations.join('; ')}"` : '';
    }
  );

  const withoutPresentationalAttrs = withoutMsoStyles.replace(
    /\s(?:class|id|lang|dir|align|valign|border|cellpadding|cellspacing|width|height|bgcolor)\s*=\s*(?:"[^"]*"|'[^']*'|[^\s>]+)/gi,
    ''
  );

  return sanitizeInlineHtml(withoutPresentationalAttrs).trim();
}

/**
 * Removes `<a>` tags while keeping their contents. Link blocks own their
 * destination at block level, so inline anchors are never allowed inside them.
 */
export function stripInlineAnchorTags(html: string): string {
  if (typeof html !== 'string' || !html) {
    return '';
  }
  return html.replace(/<\/?a\b[^>]*>/gi, '');
}

/**
 * Returns true when a string contains at least one valid HTML tag.
 */
export function isHtmlContent(value: string): boolean {
  if (typeof value !== 'string') {
    return false;
  }
  return HTML_TAG_RE.test(value);
}

/**
 * Clamps a numeric font size in pixels to [MIN_FONT_SIZE_PX, MAX_FONT_SIZE_PX].
 * Non-finite inputs fall back to 16.
 */
export function clampFontSizePx(value: number): number {
  if (!Number.isFinite(value)) {
    return 16;
  }
  return Math.min(MAX_FONT_SIZE_PX, Math.max(MIN_FONT_SIZE_PX, Math.round(value)));
}

export const MIN_LETTER_SPACING_PX = -2;
export const MAX_LETTER_SPACING_PX = 12;
export const MIN_LINE_HEIGHT = 0.8;
export const MAX_LINE_HEIGHT = 3;

/** Rounds a weight to the nearest 100 inside [300, 800]. */
export function clampFontWeight(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(800, Math.max(300, Math.round(value / 100) * 100));
}

export function clampLetterSpacingPx(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value)) return undefined;
  return Math.min(MAX_LETTER_SPACING_PX, Math.max(MIN_LETTER_SPACING_PX, value));
}

export function clampLineHeight(value: number | undefined): number | undefined {
  if (typeof value !== 'number' || !Number.isFinite(value) || value <= 0) return undefined;
  return Math.min(MAX_LINE_HEIGHT, Math.max(MIN_LINE_HEIGHT, Math.round(value * 100) / 100));
}

/**
 * Resolves the effective pixel font size from explicit px, rem, or preset size.
 */
export function resolveFontSizeNumber(
  size: TextProps['size'] | undefined,
  fontSizePx?: number,
  fontSizeRem?: string
): number {
  if (
    typeof fontSizePx === 'number' &&
    Number.isFinite(fontSizePx) &&
    fontSizePx >= MIN_FONT_SIZE_PX
  ) {
    return clampFontSizePx(fontSizePx);
  }

  if (fontSizeRem && fontSizeRem.endsWith('rem')) {
    const parsed = Number.parseFloat(fontSizeRem);
    if (Number.isFinite(parsed) && parsed > 0) {
      return clampFontSizePx(parsed * 16);
    }
  }

  if (size === 'sm') {
    return 14;
  }
  if (size === 'lg') {
    return 18;
  }
  return 16;
}

/**
 * Normalizes a user-supplied link URL, rejecting dangerous schemes and
 * prepending https:// when no allowed scheme or relative prefix is present.
 */
export function normalizeLinkUrl(raw: string): string {
  const trimmed = raw.trim();
  if (!trimmed) {
    return '';
  }

  if (/^(?:javascript|vbscript)\s*:|^data\s*:\s*text\/html/i.test(trimmed)) {
    return '';
  }

  if (/^(https?:\/\/|mailto:|tel:|\/|#)/i.test(trimmed)) {
    return trimmed;
  }

  return `https://${trimmed}`;
}

/**
 * Compares sanitized, trimmed HTML strings to determine if content changed.
 */
export function hasInlineHtmlChanged(nextHtml: string, persistedHtml: string): boolean {
  return sanitizeInlineHtml(nextHtml).trim() !== sanitizeInlineHtml(persistedHtml).trim();
}

/**
 * Resolves the enclosing Puck DraggableComponent wrapper for double-click
 * inline editing activation across iframe realms.
 */
export function resolveDblClickTarget(rootEl: ElementLike | null | undefined): ElementLike | null {
  if (!rootEl) {
    return null;
  }

  return (
    rootEl.closest?.("[class*='_DraggableComponent_']") ??
    rootEl.closest?.('[data-puck-component]') ??
    rootEl
  );
}

function resolveEventTargetElement(target: unknown): ElementLike | null {
  if (!target || typeof target !== 'object') {
    return null;
  }

  const candidate = target as ElementLike;
  if (typeof candidate.closest === 'function') {
    return candidate;
  }

  if (candidate.parentElement && typeof candidate.parentElement.closest === 'function') {
    return candidate.parentElement;
  }

  return null;
}

/**
 * Returns true only for double-click events that do not originate inside
 * resize handles or the floating rich-text toolbar.
 */
export function shouldActivateInlineEditOnEvent(
  event: DblClickEventLike | null | undefined
): boolean {
  if (!event || event.type !== 'dblclick') {
    return false;
  }

  const targetEl = resolveEventTargetElement(event.target);
  if (targetEl?.closest?.('[data-resize-handle="true"], [role="toolbar"]')) {
    return false;
  }

  return true;
}

/**
 * Collects unique Document instances to listen on for outside-click detection
 * across Puck's canvas iframe and parent editor window.
 */
export function getListeningDocuments(rootEl: ElementLike | null | undefined): DocumentLike[] {
  const docs: DocumentLike[] = [];

  const addUniqueDoc = (doc: DocumentLike | null | undefined) => {
    if (doc && !docs.includes(doc)) {
      docs.push(doc);
    }
  };

  const ownerDoc = rootEl?.ownerDocument;
  addUniqueDoc(ownerDoc);
  addUniqueDoc(ownerDoc?.defaultView?.parent?.document);

  if (typeof document !== 'undefined') {
    addUniqueDoc(document);
  }

  return docs;
}

/**
 * Safely checks whether an event target is contained within rootEl across realms.
 */
export function isEventInsideRoot(
  target: unknown,
  rootEl: ElementLike | null | undefined
): boolean {
  if (!rootEl || target === null || target === undefined || typeof rootEl.contains !== 'function') {
    return false;
  }

  return rootEl.contains(target);
}

export interface PublicTextRenderStateInput {
  content?: string | null;
  size?: TextProps['size'];
  fontSizePx?: number;
  fontSizeRem?: string;
  align?: TextProps['align'];
  color?: string;
  fontFamily?: string;
  fontWeight?: number;
  letterSpacingPx?: number;
  lineHeight?: number;
}

export interface PublicTextRenderState {
  mode: 'html' | 'text';
  html: string;
  text: string;
  fontSizePx: number;
  color: string | undefined;
  align: TextProps['align'];
  fontFamily: string | undefined;
  fontWeight: number | undefined;
  letterSpacingPx: number | undefined;
  lineHeight: number | undefined;
}

/**
 * Resolves the sanitized public/non-editing render state for both Text and
 * RichText blocks, ensuring legacy plain text renders as text children and
 * rich HTML is sanitized before injection.
 */
export function resolvePublicTextRenderState(
  input: PublicTextRenderStateInput
): PublicTextRenderState {
  const rawContent = typeof input.content === 'string' ? input.content : '';
  const htmlMode = isHtmlContent(rawContent);
  const trimmedColor = typeof input.color === 'string' ? input.color.trim() : '';
  const trimmedFontFamily = typeof input.fontFamily === 'string' ? input.fontFamily.trim() : '';

  return {
    mode: htmlMode ? 'html' : 'text',
    html: htmlMode ? sanitizeInlineHtml(rawContent) : '',
    text: rawContent,
    fontSizePx: resolveFontSizeNumber(input.size, input.fontSizePx, input.fontSizeRem),
    color: trimmedColor.length > 0 ? trimmedColor : undefined,
    align: input.align ?? 'left',
    fontFamily: trimmedFontFamily.length > 0 ? trimmedFontFamily : undefined,
    fontWeight: clampFontWeight(input.fontWeight),
    letterSpacingPx: clampLetterSpacingPx(input.letterSpacingPx),
    lineHeight: clampLineHeight(input.lineHeight),
  };
}

export interface ToolbarPositionInput {
  /** Viewport-relative top edge of the block being edited. */
  anchorTop: number;
  /** Viewport-relative bottom edge of the block being edited. */
  anchorBottom: number;
  /** Viewport-relative left edge of the block being edited. */
  anchorLeft: number;
  /** Width of the block being edited. */
  anchorWidth: number;
  toolbarWidth: number;
  toolbarHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  /** Space between the block and the toolbar. */
  gap?: number;
  /** Minimum distance from the viewport edges. */
  padding?: number;
}

export interface ToolbarPosition {
  /** Viewport-relative top offset. */
  top: number;
  /** Viewport-relative left offset. */
  left: number;
  placement: 'above' | 'below';
}

/**
 * Computes a viewport-clamped position for the floating rich text toolbar.
 * The toolbar is centered over the block, nudged inside the viewport
 * horizontally, and flipped below the block when there is not enough room above.
 */
export function computeToolbarPosition(input: ToolbarPositionInput): ToolbarPosition {
  const gap = input.gap ?? 8;
  const padding = input.padding ?? 8;

  const centeredLeft = input.anchorLeft + (input.anchorWidth - input.toolbarWidth) / 2;
  const maxLeft = Math.max(padding, input.viewportWidth - input.toolbarWidth - padding);
  const clampedLeft = Math.min(Math.max(centeredLeft, padding), maxLeft);

  const aboveTop = input.anchorTop - input.toolbarHeight - gap;
  const belowTop = input.anchorBottom + gap;
  const fitsAbove = aboveTop >= padding;
  const fitsBelow = belowTop + input.toolbarHeight <= input.viewportHeight - padding;

  let placement: ToolbarPosition['placement'] = 'above';
  let absoluteTop = aboveTop;

  if (!fitsAbove) {
    const spaceAbove = input.anchorTop - padding;
    const spaceBelow = input.viewportHeight - padding - input.anchorBottom;
    if (fitsBelow || spaceBelow > spaceAbove) {
      placement = 'below';
      absoluteTop = belowTop;
    } else {
      absoluteTop = Math.max(padding, aboveTop);
    }
  }

  const maxTop = Math.max(padding, input.viewportHeight - input.toolbarHeight - padding);
  absoluteTop = Math.min(Math.max(absoluteTop, padding), maxTop);

  return {
    top: absoluteTop,
    left: clampedLeft,
    placement,
  };
}
