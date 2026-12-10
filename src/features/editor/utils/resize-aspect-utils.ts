import type { LayoutFieldProps } from '../types.ts';
import { MIN_BLOCK_WIDTH_PERCENT, clampMarginPercent, clampWidthPercent } from './layout-utils.ts';

/**
 * Blocks whose frame follows an aspect ratio instead of an independent height.
 * Only these blocks expose the ratio-locked resize handles.
 */
export const MEDIA_ASPECT_RATIO_BLOCK_TYPES = ['ImageBoxBlock', 'VideoUpload', 'Map'] as const;

export type MediaAspectRatioBlockType = (typeof MEDIA_ASPECT_RATIO_BLOCK_TYPES)[number];

const MEDIA_ASPECT_RATIO_BLOCK_TYPE_SET = new Set<string>(MEDIA_ASPECT_RATIO_BLOCK_TYPES);

/**
 * Ratio used when a saved node has no `aspectRatio` prop yet. Image Box defaults
 * to free form; Video and Map default to the 16:9 they were inserted with.
 */
const DEFAULT_ASPECT_RATIO_VALUE: Record<MediaAspectRatioBlockType, string> = {
  ImageBoxBlock: 'auto',
  VideoUpload: '16/9',
  Map: '16/9',
};

export function isMediaAspectRatioBlockType(type: string): type is MediaAspectRatioBlockType {
  return MEDIA_ASPECT_RATIO_BLOCK_TYPE_SET.has(type);
}

/**
 * Blocks that deliberately have no vertical resize: their height is determined
 * by content and spacing, so a height handle would be meaningless. They keep the
 * horizontal handles and the bottom-right corner degrades to a width-only drag.
 */
export const NO_VERTICAL_RESIZE_BLOCK_TYPES = ['DividerBlock'] as const;

const NO_VERTICAL_RESIZE_BLOCK_TYPE_SET = new Set<string>(NO_VERTICAL_RESIZE_BLOCK_TYPES);

export function isVerticallyLockedBlockType(type: string): boolean {
  return NO_VERTICAL_RESIZE_BLOCK_TYPE_SET.has(type);
}

/**
 * True when a block has no vertical resize in its current state.
 *
 * Beyond the type registry, a Section that fills the screen already owns its
 * height (the viewport), so a height handle there would silently do nothing.
 */
export function isVerticallyLockedBlock(
  type: string,
  props?: Record<string, unknown> | null
): boolean {
  if (isVerticallyLockedBlockType(type)) return true;
  // The Navbar renders the same section shell, so a screen-filling height owns
  // its size there too and a height handle would do nothing.
  if (type === 'SectionBlock' || type === 'Navbar') return props?.heightMode === 'fill';
  return false;
}

/**
 * Parses an `"width/height"` ratio string into a positive numeric ratio.
 * Returns null for `auto` (free form) and for anything unparsable.
 */
export function parseAspectRatioValue(value: unknown): number | null {
  if (typeof value !== 'string') {
    return null;
  }

  const match = /^\s*(\d+(?:\.\d+)?)\s*\/\s*(\d+(?:\.\d+)?)\s*$/.exec(value);
  if (!match) {
    return null;
  }

  const width = Number(match[1]);
  const height = Number(match[2]);
  if (!Number.isFinite(width) || !Number.isFinite(height) || width <= 0 || height <= 0) {
    return null;
  }

  return width / height;
}

/**
 * Resolves the locked aspect ratio for a block, or null when it resizes freely.
 * Block types without a ratio prop are always free.
 */
export function resolveBlockAspectRatio(
  componentType: string,
  props?: Record<string, unknown> | null
): number | null {
  if (!isMediaAspectRatioBlockType(componentType)) {
    return null;
  }

  const raw = props?.aspectRatio;
  const value =
    typeof raw === 'string' && raw.trim().length > 0
      ? raw
      : DEFAULT_ASPECT_RATIO_VALUE[componentType];

  return parseAspectRatioValue(value);
}

export function isAspectRatioLocked(
  componentType: string,
  props?: Record<string, unknown> | null
): boolean {
  return resolveBlockAspectRatio(componentType, props) !== null;
}

/**
 * Drops a dormant vertical height so a fixed ratio fully controls the frame.
 * Free-form blocks keep their stored height.
 */
export function withoutMinHeight(
  layout: Partial<LayoutFieldProps> | undefined
): Partial<LayoutFieldProps> | undefined {
  if (!layout || layout.minHeightPx === undefined) {
    return layout;
  }

  const next = { ...layout };
  delete next.minHeightPx;
  return next;
}

export interface LockedAspectResizeParams {
  /** Corner being dragged: right anchors the left edge, left anchors the right edge. */
  edge: 'left' | 'right';
  startWidthPercent: number;
  startLeftPercent: number;
  startRightPercent: number;
  deltaX: number;
  deltaY: number;
  containerWidth: number;
  /** width / height of the locked ratio. */
  ratio: number;
}

export interface LockedAspectResizeResult {
  widthPercent: number;
  leftPercent: number;
  /** Rendered height implied by the ratio, used for the status badge only. */
  heightPx: number;
}

/**
 * Computes a ratio-preserving resize from a corner drag. Only width is stored;
 * the height always follows the CSS aspect ratio, so a vertical drag is
 * projected back onto the width so both axes feel responsive.
 */
export function calculateLockedAspectResize({
  edge,
  startWidthPercent,
  startLeftPercent,
  startRightPercent,
  deltaX,
  deltaY,
  containerWidth,
  ratio,
}: LockedAspectResizeParams): LockedAspectResizeResult {
  const fallback: LockedAspectResizeResult = {
    widthPercent: clampWidthPercent(startWidthPercent),
    leftPercent: clampMarginPercent(startLeftPercent),
    heightPx: 0,
  };

  if (
    !Number.isFinite(containerWidth) ||
    containerWidth <= 0 ||
    !Number.isFinite(ratio) ||
    ratio <= 0
  ) {
    return fallback;
  }

  const verticalWidthDelta = Number.isFinite(deltaY) ? deltaY * ratio : 0;
  const horizontalWidthDelta = edge === 'right' ? deltaX : -deltaX;
  // Positive means the frame grows wider. A mostly vertical drag is projected
  // onto the width so both axes feel responsive while the ratio is preserved.
  const widthDeltaPx =
    Math.abs(verticalWidthDelta) > Math.abs(horizontalWidthDelta)
      ? verticalWidthDelta
      : horizontalWidthDelta;
  const widthDeltaPercent = Number.isFinite(widthDeltaPx)
    ? (widthDeltaPx / containerWidth) * 100
    : 0;

  if (edge === 'right') {
    let widthPercent = clampWidthPercent(startWidthPercent + widthDeltaPercent);
    if (startLeftPercent + widthPercent > 100) {
      widthPercent = clampWidthPercent(100 - startLeftPercent);
    }

    return {
      widthPercent,
      leftPercent: clampMarginPercent(startLeftPercent),
      heightPx: Math.round((containerWidth * widthPercent) / 100 / ratio),
    };
  }

  const nextLeft = Math.max(
    0,
    Math.min(startRightPercent - MIN_BLOCK_WIDTH_PERCENT, startLeftPercent - widthDeltaPercent)
  );
  const widthPercent = clampWidthPercent(startRightPercent - nextLeft);

  return {
    widthPercent,
    leftPercent: clampMarginPercent(nextLeft),
    heightPx: Math.round((containerWidth * widthPercent) / 100 / ratio),
  };
}

/**
 * Measures the rendered media frame so switching from a fixed ratio back to
 * free form starts from the height the user currently sees.
 */
export function measureMediaFrameHeight(container: HTMLElement | null): number {
  const frame = container?.querySelector<HTMLElement>('[data-media-frame]');
  if (!frame) {
    return 0;
  }

  const height = frame.getBoundingClientRect().height;
  return Number.isFinite(height) && height > 0 ? Math.round(height) : 0;
}
