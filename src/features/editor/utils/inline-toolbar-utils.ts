import { clampFontSizePx, FONT_SIZE_PX_PRESETS } from '@/features/editor/utils/inline-text-utils';

export type TextStyleVariant = 'header' | 'subheader' | 'body';

export interface BlockFormatOption {
  label: string;
  value: TextStyleVariant;
  tag: string;
  defaultPx: number;
}

export const BLOCK_FORMAT_OPTIONS: readonly BlockFormatOption[] = [
  { label: 'Heading', value: 'header', tag: 'h1', defaultPx: 28 },
  { label: 'Subheading', value: 'subheader', tag: 'h2', defaultPx: 22 },
  { label: 'Body', value: 'body', tag: 'p', defaultPx: 16 },
];

export type ToolbarAlignValue = 'left' | 'center' | 'right';

export const TOOLBAR_ALIGN_OPTIONS: readonly {
  label: string;
  value: ToolbarAlignValue;
}[] = [
  { label: 'Align left', value: 'left' },
  { label: 'Align center', value: 'center' },
  { label: 'Align right', value: 'right' },
];

export const COLOR_SWATCHES = [
  '#0f172a',
  '#334155',
  '#64748b',
  '#dc2626',
  '#2563eb',
  '#16a34a',
  '#ffffff',
] as const;

export interface ActiveToolbarFormats {
  bold: boolean;
  italic: boolean;
  underline: boolean;
  strikeThrough: boolean;
  link: boolean;
  linkHref: string | null;
  linkTarget?: string | null;
  unorderedList: boolean;
  orderedList: boolean;
  color: string | null;
  styleVariant: TextStyleVariant;
}

export interface StyleLike {
  fontWeight?: string;
  fontStyle?: string;
  textDecoration?: string;
  textDecorationLine?: string;
  color?: string;
}

export interface ToolbarNodeLike {
  nodeType?: number;
  tagName?: string;
  nodeName?: string;
  parentElement?: ToolbarNodeLike | null;
  parentNode?: ToolbarNodeLike | null;
  style?: StyleLike;
  getAttribute?(name: string): string | null;
}

export interface SelectionLike {
  anchorNode?: ToolbarNodeLike | null;
  focusNode?: ToolbarNodeLike | null;
  rangeCount?: number;
  getRangeAt?(index: number): { commonAncestorContainer?: ToolbarNodeLike | null } | null;
}

export interface QueryCommandDocumentLike {
  queryCommandState?(commandId: string): boolean;
}

export interface DetectActiveFormatsParams {
  doc?: QueryCommandDocumentLike | null;
  editableEl?: ToolbarNodeLike | null;
  selection?: SelectionLike | null;
  fallbackFontSizePx: number;
  fallbackColor?: string | null;
}

const HEX_3_RE = /^#([0-9a-f]{3})$/i;
const HEX_6_RE = /^#([0-9a-f]{6})$/i;
const RGB_RE =
  /^rgba?\(\s*(\d{1,3})\s*,\s*(\d{1,3})\s*,\s*(\d{1,3})(?:\s*,\s*([0-9]*\.?[0-9]+))?\s*\)$/i;

function toHexByte(value: number): string {
  const clamped = Math.min(255, Math.max(0, Math.round(value)));
  return clamped.toString(16).padStart(2, '0');
}

/**
 * Normalizes `#rgb`, `#rrggbb`, `rgb(r, g, b)`, and `rgba(r, g, b, a)` color
 * strings into lowercase `#rrggbb` hex strings, returning `null` for invalid
 * or non-concrete values (e.g. `inherit`, `transparent`, empty strings).
 */
export function normalizeColorToHex(raw: string | null | undefined): string | null {
  if (typeof raw !== 'string') {
    return null;
  }

  const trimmed = raw.trim();
  if (!trimmed) {
    return null;
  }

  const hex6Match = HEX_6_RE.exec(trimmed);
  if (hex6Match?.[1]) {
    return `#${hex6Match[1].toLowerCase()}`;
  }

  const hex3Match = HEX_3_RE.exec(trimmed);
  if (hex3Match?.[1]) {
    const hex = hex3Match[1].toLowerCase();
    const r = hex.charAt(0);
    const g = hex.charAt(1);
    const b = hex.charAt(2);
    return `#${r}${r}${g}${g}${b}${b}`;
  }

  const rgbMatch = RGB_RE.exec(trimmed);
  if (rgbMatch && rgbMatch[1] && rgbMatch[2] && rgbMatch[3]) {
    if (rgbMatch[4] !== undefined && Number.parseFloat(rgbMatch[4]) === 0) {
      return null;
    }
    const r = Number.parseInt(rgbMatch[1], 10);
    const g = Number.parseInt(rgbMatch[2], 10);
    const b = Number.parseInt(rgbMatch[3], 10);
    return `#${toHexByte(r)}${toHexByte(g)}${toHexByte(b)}`;
  }

  return null;
}

function isBoldFontWeight(weight: string | undefined): boolean {
  if (!weight) {
    return false;
  }
  const normalized = weight.trim().toLowerCase();
  if (normalized === 'bold' || normalized === 'bolder') {
    return true;
  }
  const numeric = Number.parseInt(normalized, 10);
  return Number.isFinite(numeric) && numeric >= 600;
}

function getDefaultStyleVariant(): TextStyleVariant {
  return 'body';
}

function getSelectionStartNode(
  selection: SelectionLike | null | undefined
): ToolbarNodeLike | null {
  if (!selection) {
    return null;
  }
  if (selection.anchorNode) {
    return selection.anchorNode;
  }
  if (selection.focusNode) {
    return selection.focusNode;
  }
  if (
    selection.rangeCount &&
    selection.rangeCount > 0 &&
    typeof selection.getRangeAt === 'function'
  ) {
    return selection.getRangeAt(0)?.commonAncestorContainer ?? null;
  }
  return null;
}

/**
 * Inspects DOM selection ancestors up to `editableEl` (without `instanceof`)
 * combined with safe `doc.queryCommandState` fallbacks to determine active
 * inline and block formatting states for the floating rich-text toolbar.
 */
export function detectActiveFormats({
  doc,
  editableEl,
  selection,
  fallbackColor,
}: DetectActiveFormatsParams): ActiveToolbarFormats {
  const safeQueryCommandState = (commandId: string): boolean => {
    if (!doc || typeof doc.queryCommandState !== 'function') {
      return false;
    }
    try {
      return doc.queryCommandState(commandId);
    } catch {
      return false;
    }
  };

  let bold = false;
  let italic = false;
  let underline = false;
  let strikeThrough = false;
  let link = false;
  let linkHref: string | null = null;
  let linkTarget: string | null = null;
  let listResolved = false;
  let unorderedList = false;
  let orderedList = false;
  let detectedColor: string | null = null;
  let styleVariantResolved = false;
  let styleVariant = getDefaultStyleVariant();

  let current = getSelectionStartNode(selection);
  while (current && current !== editableEl) {
    const tag = (current.tagName ?? current.nodeName ?? '').toLowerCase();
    const style = current.style;

    if (tag === 'b' || tag === 'strong' || isBoldFontWeight(style?.fontWeight)) {
      bold = true;
    }

    const fontStyle = style?.fontStyle?.trim().toLowerCase();
    if (tag === 'i' || tag === 'em' || fontStyle === 'italic' || fontStyle === 'oblique') {
      italic = true;
    }

    const textDecoration =
      `${style?.textDecoration ?? ''} ${style?.textDecorationLine ?? ''}`.toLowerCase();
    if (tag === 'u' || textDecoration.includes('underline')) {
      underline = true;
    }
    if (
      tag === 's' ||
      tag === 'strike' ||
      tag === 'del' ||
      textDecoration.includes('line-through')
    ) {
      strikeThrough = true;
    }

    if (tag === 'a') {
      link = true;
      if (linkHref === null && typeof current.getAttribute === 'function') {
        linkHref = current.getAttribute('href') ?? null;
      }
      if (linkTarget === null && typeof current.getAttribute === 'function') {
        linkTarget = current.getAttribute('target') ?? null;
      }
    }

    if (!listResolved && (tag === 'ul' || tag === 'ol')) {
      listResolved = true;
      unorderedList = tag === 'ul';
      orderedList = tag === 'ol';
    }

    if (detectedColor === null) {
      const styleColor = normalizeColorToHex(style?.color);
      const attrColor =
        typeof current.getAttribute === 'function'
          ? normalizeColorToHex(current.getAttribute('color'))
          : null;
      detectedColor = styleColor ?? attrColor;
    }

    if (!styleVariantResolved) {
      if (tag === 'h1') {
        styleVariant = 'header';
        styleVariantResolved = true;
      } else if (tag === 'h2') {
        styleVariant = 'subheader';
        styleVariantResolved = true;
      } else if (tag === 'p') {
        styleVariant = getDefaultStyleVariant();
        styleVariantResolved = true;
      }
    }

    current = current.parentElement ?? current.parentNode ?? null;
  }

  return {
    bold: bold || safeQueryCommandState('bold'),
    italic: italic || safeQueryCommandState('italic'),
    underline: underline || safeQueryCommandState('underline'),
    strikeThrough: strikeThrough || safeQueryCommandState('strikeThrough'),
    link,
    linkHref,
    linkTarget,
    unorderedList: listResolved ? unorderedList : safeQueryCommandState('insertUnorderedList'),
    orderedList: listResolved ? orderedList : safeQueryCommandState('insertOrderedList'),
    color: detectedColor ?? normalizeColorToHex(fallbackColor),
    styleVariant,
  };
}

/**
 * Steps a pixel font size up or down through the given preset ladder,
 * clamping to the lowest/highest preset at the boundaries.
 */
export function stepFontSizePreset(
  currentPx: number,
  direction: 'up' | 'down',
  presets: readonly number[] = FONT_SIZE_PX_PRESETS
): number {
  if (presets.length === 0) {
    return clampFontSizePx(currentPx);
  }

  const base = Number.isFinite(currentPx) ? currentPx : 16;

  if (direction === 'up') {
    for (const preset of presets) {
      if (preset > base) {
        return preset;
      }
    }
    return presets[presets.length - 1] ?? clampFontSizePx(base);
  }

  for (let i = presets.length - 1; i >= 0; i -= 1) {
    const preset = presets[i];
    if (preset !== undefined && preset < base) {
      return preset;
    }
  }
  return presets[0] ?? clampFontSizePx(base);
}

/**
 * Parses a font-size draft input string and clamps it via `clampFontSizePx`,
 * falling back to `fallbackPx` when empty or non-numeric.
 */
export function commitFontSizeDraft(raw: string, fallbackPx: number): number {
  const trimmed = raw.trim();
  if (!trimmed) {
    return clampFontSizePx(fallbackPx);
  }

  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed)) {
    return clampFontSizePx(fallbackPx);
  }

  return clampFontSizePx(parsed);
}
