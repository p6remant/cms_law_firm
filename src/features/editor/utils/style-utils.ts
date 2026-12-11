import type { CSSProperties } from 'react';
import {
  clampFontSizePx,
  clampFontWeight,
  clampLetterSpacingPx,
  clampLineHeight,
} from './inline-text-utils.ts';

export {
  MAX_LETTER_SPACING_PX,
  MAX_LINE_HEIGHT,
  MIN_LETTER_SPACING_PX,
  MIN_LINE_HEIGHT,
  clampFontWeight,
  clampLetterSpacingPx,
  clampLineHeight,
} from './inline-text-utils.ts';

/**
 * Shared typography and surface styling for the Style panels.
 *
 * Every block stores its style as loose optional props, so these resolvers are
 * the single place that turns them into CSS. Values are clamped rather than
 * rejected: a page saved with a 900 weight or a 400px radius should still render
 * something sensible instead of leaking a broken declaration.
 */

export const FONT_WEIGHT_VALUES = [300, 400, 500, 600, 700, 800] as const;
export type FontWeight = (typeof FONT_WEIGHT_VALUES)[number];

export const MAX_SURFACE_BORDER_WIDTH_PX = 16;
export const MAX_SURFACE_RADIUS_PX = 64;

export const SURFACE_SHADOWS: Record<string, string> = {
  none: 'none',
  sm: '0 1px 2px rgb(15 23 42 / 0.08)',
  md: '0 8px 24px rgb(15 23 42 / 0.12)',
  lg: '0 18px 48px rgb(15 23 42 / 0.18)',
  xl: '0 28px 72px rgb(15 23 42 / 0.22)',
};

export const SURFACE_BORDER_STYLES = ['solid', 'dashed', 'dotted', 'double'] as const;
export type SurfaceBorderStyle = (typeof SURFACE_BORDER_STYLES)[number];

export interface TypographyStyleInput {
  fontFamily?: unknown;
  fontSizePx?: unknown;
  fontWeight?: unknown;
  /** Text colour. `textColor` wins so blocks whose `color` means something else can coexist. */
  color?: unknown;
  textColor?: unknown;
  letterSpacingPx?: unknown;
  lineHeight?: unknown;
}

export interface SurfaceStyleInput {
  surfaceColor?: unknown;
  surfaceBorderWidth?: unknown;
  surfaceBorderStyle?: unknown;
  surfaceBorderColor?: unknown;
  surfaceRadius?: unknown;
  surfaceShadow?: unknown;
}

function toFiniteNumber(value: unknown): number | undefined {
  return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
}

function toTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

export function clampSurfaceBorderWidth(value: unknown): number {
  const numeric = toFiniteNumber(value);
  if (numeric === undefined || numeric <= 0) return 0;
  return Math.min(MAX_SURFACE_BORDER_WIDTH_PX, Math.round(numeric));
}

export function clampSurfaceRadius(value: unknown): number {
  const numeric = toFiniteNumber(value);
  if (numeric === undefined || numeric <= 0) return 0;
  return Math.min(MAX_SURFACE_RADIUS_PX, Math.round(numeric));
}

export function normalizeSurfaceBorderStyle(value: unknown): SurfaceBorderStyle {
  return SURFACE_BORDER_STYLES.includes(value as SurfaceBorderStyle)
    ? (value as SurfaceBorderStyle)
    : 'solid';
}

/**
 * Resolves the typography props into inline CSS. Returns an empty object when
 * nothing is set so blocks keep their Tailwind defaults untouched.
 */
export function resolveTypographyStyle(input: TypographyStyleInput): CSSProperties {
  const style: CSSProperties = {};

  const fontFamily = toTrimmedString(input.fontFamily);
  if (fontFamily) style.fontFamily = fontFamily;

  const fontSize = toFiniteNumber(input.fontSizePx);
  if (fontSize !== undefined && fontSize > 0)
    style.fontSize = `${String(clampFontSizePx(fontSize))}px`;

  const fontWeight = clampFontWeight(toFiniteNumber(input.fontWeight));
  if (fontWeight !== undefined) style.fontWeight = fontWeight;

  const color = toTrimmedString(input.textColor) || toTrimmedString(input.color);
  if (color) style.color = color;

  const letterSpacing = clampLetterSpacingPx(toFiniteNumber(input.letterSpacingPx));
  if (letterSpacing !== undefined && letterSpacing !== 0) {
    style.letterSpacing = `${String(letterSpacing)}px`;
  }

  const lineHeight = clampLineHeight(toFiniteNumber(input.lineHeight));
  if (lineHeight !== undefined) style.lineHeight = lineHeight;

  return style;
}

/**
 * Resolves the surface props (background, border, radius, shadow) into inline
 * CSS for the block's frame.
 */
export function resolveSurfaceStyle(input: SurfaceStyleInput): CSSProperties {
  const style: CSSProperties = {};

  const background = toTrimmedString(input.surfaceColor);
  if (background) style.backgroundColor = background;

  const borderWidth = clampSurfaceBorderWidth(input.surfaceBorderWidth);
  if (borderWidth > 0) {
    style.borderWidth = `${String(borderWidth)}px`;
    style.borderStyle = normalizeSurfaceBorderStyle(input.surfaceBorderStyle);
    style.borderColor = toTrimmedString(input.surfaceBorderColor) || 'currentColor';
  }

  const radius = clampSurfaceRadius(input.surfaceRadius);
  if (radius > 0) style.borderRadius = `${String(radius)}px`;

  const shadow = toTrimmedString(input.surfaceShadow);
  if (shadow && SURFACE_SHADOWS[shadow]) style.boxShadow = SURFACE_SHADOWS[shadow];

  return style;
}

/** Clamps a 0–100 percentage control, falling back when unset. */
export function clampPercent(value: unknown, fallback: number): number {
  const numeric = toFiniteNumber(value);
  return numeric === undefined ? fallback : Math.min(100, Math.max(0, numeric));
}

export interface BackgroundLayerInput {
  backgroundImage?: unknown;
  backgroundImageOpacity?: unknown;
  backgroundPosition?: unknown;
  overlayColor?: unknown;
  overlayOpacity?: unknown;
}

/**
 * Inline styles for the image and overlay layers behind a container. A layer is
 * omitted when it would paint nothing. The overlay uses `background` so a
 * gradient works as well as a flat colour.
 */
export function resolveBackgroundLayers(input: BackgroundLayerInput): {
  image?: CSSProperties;
  overlay?: CSSProperties;
} {
  const imageUrl = toTrimmedString(input.backgroundImage);
  const overlayColor = toTrimmedString(input.overlayColor);
  const imageOpacity = clampPercent(input.backgroundImageOpacity, 100);
  const overlayOpacity = clampPercent(input.overlayOpacity, 50);
  const position = toTrimmedString(input.backgroundPosition) || 'center';

  return {
    image:
      imageUrl && imageOpacity > 0
        ? {
            backgroundImage: `url(${JSON.stringify(imageUrl)})`,
            backgroundPosition: position,
            opacity: imageOpacity / 100,
          }
        : undefined,
    overlay:
      overlayColor && overlayOpacity > 0
        ? { background: overlayColor, opacity: overlayOpacity / 100 }
        : undefined,
  };
}

/** True when a resolver produced no declarations, used to skip wrapper markup. */
export function isEmptyStyle(style: CSSProperties): boolean {
  return Object.keys(style).length === 0;
}
