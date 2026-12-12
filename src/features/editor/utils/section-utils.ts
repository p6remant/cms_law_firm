import type { CSSProperties } from 'react';
import { SURFACE_SWATCH_SOURCES } from '@/features/editor/config/color-swatches';
import type {
  LayoutFieldProps,
  SectionBackground,
  SectionBorderSide,
  SectionBorderStyle,
  SectionContentWidth,
  SectionHeightMode,
} from '@/features/editor/types';
import { clampMinHeightPx, resolveBlockLayoutStyle } from '@/features/editor/utils/layout-utils';

/**
 * Background presets offered by the Section toolbar and inspector. Every value
 * except `none` and `custom` maps to a `@theme` colour token, so the classes stay
 * static strings and are picked up by Tailwind's scanner.
 */
export const SECTION_BACKGROUNDS: readonly SectionBackground[] = [
  'none',
  'surface',
  'paper',
  'paper-alt',
  'line',
  'dark',
  'ink',
  'accent',
  'accent-dark',
  'custom',
];

export const SECTION_BACKGROUND_OPTIONS: { label: string; value: SectionBackground }[] = [
  { label: 'None', value: 'none' },
  { label: 'Surface (white)', value: 'surface' },
  { label: 'Paper', value: 'paper' },
  { label: 'Paper alt', value: 'paper-alt' },
  { label: 'Line', value: 'line' },
  { label: 'Dark', value: 'dark' },
  { label: 'Ink', value: 'ink' },
  { label: 'Accent', value: 'accent' },
  { label: 'Accent dark', value: 'accent-dark' },
  { label: 'Custom colour', value: 'custom' },
];

export const SECTION_HEIGHT_MODE_OPTIONS: { label: string; value: SectionHeightMode }[] = [
  { label: 'Fits content', value: 'auto' },
  { label: 'Fills the screen', value: 'fill' },
  { label: 'Fixed height', value: 'custom' },
];

export const SECTION_BORDER_STYLE_OPTIONS: { label: string; value: SectionBorderStyle }[] = [
  { label: 'Solid', value: 'solid' },
  { label: 'Dashed', value: 'dashed' },
  { label: 'Dotted', value: 'dotted' },
];

export const SECTION_BORDER_SIDE_OPTIONS: { label: string; value: SectionBorderSide }[] = [
  { label: 'All sides', value: 'all' },
  { label: 'Top only', value: 'top' },
  { label: 'Right only', value: 'right' },
  { label: 'Bottom only', value: 'bottom' },
  { label: 'Left only', value: 'left' },
];

export const SECTION_CONTENT_WIDTH_OPTIONS: { label: string; value: SectionContentWidth }[] = [
  { label: 'Full width', value: 'full' },
  { label: 'Page column', value: 'page' },
  { label: 'Narrow column', value: 'narrow' },
];

const SURFACE_CLASS: Record<Exclude<SectionBackground, 'none' | 'custom'>, string> = {
  surface: 'bg-surface',
  paper: 'bg-paper',
  'paper-alt': 'bg-paper-alt',
  line: 'bg-line',
  dark: 'bg-dark',
  ink: 'bg-ink',
  accent: 'bg-accent',
  'accent-dark': 'bg-accent-dark',
};

export const MAX_SECTION_BORDER_WIDTH = 8;
export const MAX_SECTION_BORDER_RADIUS = 32;
/** Height used when the user first switches the section to a custom height. */
export const DEFAULT_SECTION_MIN_HEIGHT_PX = 480;

export function normalizeSectionBackground(value: unknown): SectionBackground {
  return SECTION_BACKGROUNDS.includes(value as SectionBackground)
    ? (value as SectionBackground)
    : 'none';
}

export function normalizeSectionHeightMode(value: unknown): SectionHeightMode {
  if (value === 'fill' || value === 'custom' || value === 'auto') {
    return value;
  }
  return 'auto';
}

export function normalizeSectionBorderStyle(value: unknown): SectionBorderStyle {
  if (value === 'dashed' || value === 'dotted' || value === 'solid') {
    return value;
  }
  return 'solid';
}

/** Normalizes the stored border edge, defaulting to every side. */
export function normalizeSectionBorderSide(value: unknown): SectionBorderSide {
  if (value === 'top' || value === 'right' || value === 'bottom' || value === 'left') {
    return value;
  }
  return 'all';
}

/** Normalizes the stored content width, defaulting to the full band. */
export function normalizeSectionContentWidth(value: unknown): SectionContentWidth {
  if (value === 'page' || value === 'narrow') {
    return value;
  }
  return 'full';
}

export function clampSectionBorderWidth(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.min(MAX_SECTION_BORDER_WIDTH, Math.round(numeric));
}

export function clampSectionBorderRadius(value: unknown): number {
  const numeric = typeof value === 'number' ? value : Number(value);
  if (!Number.isFinite(numeric) || numeric <= 0) return 0;
  return Math.min(MAX_SECTION_BORDER_RADIUS, Math.round(numeric));
}

/**
 * Returns the Tailwind background class for a preset. Custom and none backgrounds
 * are handled through inline styles / nothing at all.
 */
export function resolveSectionSurfaceClass(background: unknown): string {
  const resolved = normalizeSectionBackground(background);
  if (resolved === 'none' || resolved === 'custom') return '';
  return SURFACE_CLASS[resolved];
}

/**
 * Hex shown in the background colour trigger. Custom backgrounds use their own
 * value; presets resolve back to the token hex they represent.
 */
export function resolveSectionBackgroundHex(background: unknown, backgroundColor?: string): string {
  const resolved = normalizeSectionBackground(background);
  if (resolved === 'none') return '';
  if (resolved === 'custom') return backgroundColor?.trim() ?? '';
  return SURFACE_SWATCH_SOURCES.find((source) => source.background === resolved)?.hex ?? '';
}

/**
 * Maps a picked hex back onto a background preset, so choosing a token colour
 * keeps rendering the static Tailwind class instead of an inline value.
 */
export function resolveSectionBackgroundFromHex(hex: string): SectionBackground {
  const normalized = hex.trim().toLowerCase();
  if (!normalized) return 'none';
  const match = SURFACE_SWATCH_SOURCES.find((source) => source.hex === normalized);
  return match ? match.background : 'custom';
}

/**
 * Height mode actually shown in the UI. Dragging the block writes
 * `layout.minHeightPx` directly, so a stored height always reads as `custom`
 * without the block having to rewrite its own props.
 */
export function resolveSectionHeightMode(
  heightMode: unknown,
  layout?: Partial<LayoutFieldProps>
): SectionHeightMode {
  const normalized = normalizeSectionHeightMode(heightMode);
  if (normalized === 'fill') return 'fill';
  if (normalized === 'custom') return 'custom';
  return clampMinHeightPx(layout?.minHeightPx) > 0 ? 'custom' : 'auto';
}

export type ResolveSectionStyleParams = {
  layout?: Partial<LayoutFieldProps>;
  background?: unknown;
  backgroundColor?: string;
  borderWidth?: unknown;
  borderStyle?: unknown;
  borderSides?: unknown;
  borderColor?: string;
  borderRadius?: unknown;
  borderRadiusFull?: unknown;
  heightMode?: unknown;
  position?: unknown;
  insetTop?: unknown;
  insetRight?: unknown;
  insetBottom?: unknown;
  insetLeft?: unknown;
  zIndex?: unknown;
  overflow?: unknown;
  boxShadow?: unknown;
  widthMode?: unknown;
};

const SHADOW_VALUE: Record<string, string> = {
  sm: '0 1px 2px rgb(15 23 42 / 0.08)',
  md: '0 8px 24px rgb(15 23 42 / 0.12)',
  lg: '0 18px 48px rgb(15 23 42 / 0.18)',
  xl: '0 28px 72px rgb(15 23 42 / 0.22)',
};

/**
 * Builds the Section's inline style.
 *
 * Padding comes from the block layout (`layout.paddingBox`), but unlike
 * `BlockLayout` it is applied on the section element itself so a background
 * colour covers the padding too. Height is always a minimum: `fill` uses the
 * small-viewport unit so mobile browser chrome does not resize the section, and
 * a custom height keeps the value the user dragged or typed.
 */
export function resolveSectionStyle({
  layout,
  background,
  backgroundColor,
  borderWidth,
  borderStyle,
  borderSides,
  borderColor,
  borderRadius,
  borderRadiusFull,
  heightMode,
  position,
  insetTop,
  insetRight,
  insetBottom,
  insetLeft,
  zIndex,
  overflow,
  boxShadow,
  widthMode,
}: ResolveSectionStyleParams): CSSProperties {
  const resolvedBackground = normalizeSectionBackground(background);
  const resolvedBorderWidth = clampSectionBorderWidth(borderWidth);
  const radius = clampSectionBorderRadius(borderRadius);
  const resolvedPosition =
    position === 'relative' ||
    position === 'absolute' ||
    position === 'fixed' ||
    position === 'sticky'
      ? position
      : 'static';

  const style: CSSProperties = {
    ...resolveBlockLayoutStyle(layout, { applyWidth: false }),
    display: 'flex',
    flexDirection: 'column',
    // Default sections stay `relative` so background layers and absolute
    // children are positioned against the section itself.
    position: resolvedPosition === 'static' ? 'relative' : resolvedPosition,
    // The percentage width is applied by BlockWidthWrapper at the block root, so
    // the section only fills (or hugs) that frame. Applying the percentage here
    // as well would multiply it, because the section sits inside the wrapper.
    width: widthMode === 'fit' ? 'fit-content' : '100%',
  };

  if (resolvedPosition !== 'static') {
    if (typeof insetTop === 'number' && Number.isFinite(insetTop))
      style.top = `${String(Math.round(insetTop))}px`;
    if (typeof insetRight === 'number' && Number.isFinite(insetRight))
      style.right = `${String(Math.round(insetRight))}px`;
    if (typeof insetBottom === 'number' && Number.isFinite(insetBottom))
      style.bottom = `${String(Math.round(insetBottom))}px`;
    if (typeof insetLeft === 'number' && Number.isFinite(insetLeft))
      style.left = `${String(Math.round(insetLeft))}px`;
    if (typeof zIndex === 'number' && Number.isFinite(zIndex)) style.zIndex = Math.round(zIndex);
  }

  if (overflow === 'hidden') style.overflow = 'hidden';
  if (typeof boxShadow === 'string' && SHADOW_VALUE[boxShadow]) {
    style.boxShadow = SHADOW_VALUE[boxShadow];
  }

  if (normalizeSectionHeightMode(heightMode) === 'fill') {
    // One control wins: a fill screen height ignores a stored pixel height.
    style.minHeight = '100svh';
  } else if (normalizeSectionHeightMode(heightMode) === 'custom') {
    // A custom height picked from the inspector has no dragged value yet.
    const customHeight = clampMinHeightPx(layout?.minHeightPx);
    style.minHeight = `${String(customHeight > 0 ? customHeight : DEFAULT_SECTION_MIN_HEIGHT_PX)}px`;
  }

  if (resolvedBackground === 'custom' && backgroundColor && backgroundColor.trim().length > 0) {
    style.backgroundColor = backgroundColor.trim();
  }

  if (resolvedBorderWidth > 0) {
    style.borderStyle = normalizeSectionBorderStyle(borderStyle);
    style.borderColor =
      borderColor && borderColor.trim().length > 0 ? borderColor.trim() : 'currentColor';

    const side = normalizeSectionBorderSide(borderSides);
    if (side === 'all') {
      style.borderWidth = `${String(resolvedBorderWidth)}px`;
    } else {
      // Per-side borders must zero the other edges explicitly; otherwise the
      // inherited `border-style`/`border-color` would paint all four.
      const width = `${String(resolvedBorderWidth)}px`;
      const zero = '0px';
      style.borderTopWidth = side === 'top' ? width : zero;
      style.borderRightWidth = side === 'right' ? width : zero;
      style.borderBottomWidth = side === 'bottom' ? width : zero;
      style.borderLeftWidth = side === 'left' ? width : zero;
    }
  }

  if (borderRadiusFull === true) {
    style.borderRadius = '9999px';
  } else if (radius > 0) {
    style.borderRadius = `${String(radius)}px`;
  }

  return style;
}
