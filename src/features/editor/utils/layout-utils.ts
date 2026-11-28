import type { CSSProperties } from 'react';
import type { LayoutFieldProps, TextAlign } from '../types.ts';

export const MIN_BLOCK_WIDTH_PERCENT = 10;
export const MAX_BLOCK_WIDTH_PERCENT = 100;
export const DEFAULT_BLOCK_WIDTH_PERCENT = 100;
export const DEFAULT_BLOCK_ALIGNMENT: TextAlign = 'center';

export type ResizeEdge = 'left' | 'right';

export interface ResolvedBlockWidthStyle {
  widthPercent: number;
  align: TextAlign;
  isResized: boolean;
  style: CSSProperties;
}

export interface CalculateResizedWidthPercentParams {
  startWidthPercent: number;
  deltaX: number;
  containerWidth: number;
  edge: ResizeEdge;
}

export interface ResolveBlockLayoutStyleOptions {
  applyWidth?: boolean;
}

const HORIZONTAL_ALIGN_MARGINS: Record<
  TextAlign,
  Pick<CSSProperties, 'marginLeft' | 'marginRight'>
> = {
  left: { marginLeft: 0, marginRight: 'auto' },
  center: { marginLeft: 'auto', marginRight: 'auto' },
  right: { marginLeft: 'auto', marginRight: 0 },
};

function toFiniteNumber(value: unknown): number | null {
  if (typeof value === 'number') {
    return Number.isFinite(value) ? value : null;
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    if (trimmed.length === 0) {
      return null;
    }
    const parsed = Number(trimmed);
    return Number.isFinite(parsed) ? parsed : null;
  }

  return null;
}

/**
 * Rounds and clamps an unknown width value into the supported 10-100 percentage range,
 * defaulting invalid or missing values to 100.
 */
export function clampWidthPercent(value: unknown): number {
  const numeric = toFiniteNumber(value);
  if (numeric === null) {
    return DEFAULT_BLOCK_WIDTH_PERCENT;
  }

  const rounded = Math.round(numeric);
  return Math.min(MAX_BLOCK_WIDTH_PERCENT, Math.max(MIN_BLOCK_WIDTH_PERCENT, rounded));
}

/**
 * Resolves a block alignment value to one of 'left', 'center', or 'right',
 * falling back to DEFAULT_BLOCK_ALIGNMENT ('center').
 */
export function resolveBlockAlignment(align: unknown): TextAlign {
  if (align === 'left' || align === 'center' || align === 'right') {
    return align;
  }

  return DEFAULT_BLOCK_ALIGNMENT;
}

/**
 * Computes normalized width percentage, alignment, resized flag, and CSSProperties
 * for a block layout configuration.
 */
export function resolveBlockWidthStyle(
  layout?: Partial<LayoutFieldProps>
): ResolvedBlockWidthStyle {
  const widthPercent = clampWidthPercent(layout?.widthPercent);
  const align = resolveBlockAlignment(layout?.align);
  const isResized = widthPercent < MAX_BLOCK_WIDTH_PERCENT;

  if (!isResized) {
    return {
      widthPercent,
      align,
      isResized,
      style: { width: '100%' },
    };
  }

  return {
    widthPercent,
    align,
    isResized,
    style: {
      width: `${String(widthPercent)}%`,
      ...HORIZONTAL_ALIGN_MARGINS[align],
    },
  };
}

/**
 * Computes the next clamped integer width percentage from a horizontal drag delta
 * relative to the container width and active resize edge.
 */
export function calculateResizedWidthPercent({
  startWidthPercent,
  deltaX,
  containerWidth,
  edge,
}: CalculateResizedWidthPercentParams): number {
  const baseWidth = clampWidthPercent(startWidthPercent);

  if (!Number.isFinite(containerWidth) || containerWidth <= 0 || !Number.isFinite(deltaX)) {
    return baseWidth;
  }

  const signedDelta = edge === 'left' ? -deltaX : deltaX;
  const nextWidth = baseWidth + (signedDelta / containerWidth) * 100;

  return clampWidthPercent(nextWidth);
}

/**
 * Resolves layout props against a fallback layout while preserving absence of optional
 * widthPercent and align keys when neither input specifies them.
 */
export function resolveLayoutProps(
  layout: Partial<LayoutFieldProps> | undefined,
  fallbackLayout: LayoutFieldProps
): LayoutFieldProps {
  const padding =
    typeof layout?.padding === 'string' && layout.padding.trim().length > 0
      ? layout.padding
      : fallbackLayout.padding;

  const resolved: LayoutFieldProps = { padding };

  if (layout?.widthPercent !== undefined) {
    resolved.widthPercent = clampWidthPercent(layout.widthPercent);
  } else if (fallbackLayout.widthPercent !== undefined) {
    resolved.widthPercent = clampWidthPercent(fallbackLayout.widthPercent);
  }

  if (layout?.align !== undefined) {
    resolved.align = resolveBlockAlignment(layout.align);
  } else if (fallbackLayout.align !== undefined) {
    resolved.align = resolveBlockAlignment(fallbackLayout.align);
  }

  return resolved;
}

/**
 * Resolves container CSSProperties for vertical padding and optional percentage width/alignment.
 */
export function resolveBlockLayoutStyle(
  layout?: Partial<LayoutFieldProps>,
  options?: ResolveBlockLayoutStyleOptions
): CSSProperties {
  const padding =
    typeof layout?.padding === 'string' && layout.padding.trim().length > 0
      ? layout.padding
      : '0px';
  const applyWidth = options?.applyWidth ?? true;

  if (!applyWidth) {
    return {
      paddingTop: padding,
      paddingBottom: padding,
    };
  }

  const { style: widthStyle } = resolveBlockWidthStyle(layout);

  return {
    paddingTop: padding,
    paddingBottom: padding,
    ...widthStyle,
  };
}
