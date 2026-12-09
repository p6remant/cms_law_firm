import type { ColumnGroupWidthMode, LayoutFieldProps } from '@/features/editor/types';
import { isFitContentLayout, isGrowLayout } from '@/features/editor/utils/layout-utils';

/** Percentage widths offered by the Box width control. */
export const BOX_WIDTH_OPTIONS = [100, 75, 50, 33, 25] as const;

/** Select value used when a box hugs its content. */
export const BOX_FIT_VALUE = 'fit';

/** Select value used when a box shares the row equally with its siblings. */
export const BOX_EQUAL_VALUE = 'equal';

/**
 * Maps a box layout to the value shown in the width select. Grow (Equal) wins
 * over everything because it is what the flex item actually uses. Fit comes
 * next, presets are reported as-is, and any other dragged width keeps its own
 * option instead of being rounded to a preset.
 */
export function resolveWidthValue(layout?: Partial<LayoutFieldProps>): string {
  if (isGrowLayout(layout)) return BOX_EQUAL_VALUE;
  if (isFitContentLayout(layout)) return BOX_FIT_VALUE;
  const width = layout?.widthPercent;
  if (typeof width === 'number') {
    const match = BOX_WIDTH_OPTIONS.find((option) => option === width);
    if (match !== undefined) return String(match);
    return String(Math.min(100, Math.max(10, Math.round(width))));
  }
  return '100';
}

/** Reads the width mode of a Column collection from its boxes: all grow = Equal. */
export function resolveColumnWidthMode(layouts: readonly unknown[]): ColumnGroupWidthMode {
  if (layouts.length === 0) return 'equal';
  return layouts.every((layout) => isGrowLayout(layout)) ? 'equal' : 'custom';
}

/**
 * Percentage each box gets when a collection of `count` boxes is distributed.
 * Rounded down so the boxes can never overflow the row; the leftover pixels are
 * absorbed by the flex layout.
 */
export function sharedWidthPercent(count: number): number {
  if (!Number.isFinite(count) || count <= 0) return 100;
  return Math.max(10, Math.floor(100 / count));
}

/** Layout for a box that shares the row equally. */
export function withEqualBoxWidth(layout?: Partial<LayoutFieldProps>): Partial<LayoutFieldProps> {
  return { ...layout, grow: true, fitContent: false, marginLeftPercent: undefined };
}

/** Layout for a box that keeps its own width inside a Custom collection. */
export function withCustomBoxWidth(
  layout: Partial<LayoutFieldProps> | undefined,
  widthPercent: number
): Partial<LayoutFieldProps> {
  return {
    ...layout,
    grow: false,
    fitContent: false,
    widthPercent,
    marginLeftPercent: undefined,
  };
}
