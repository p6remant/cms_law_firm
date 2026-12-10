import type { CSSProperties } from 'react';
import type { LayoutFieldProps, TextAlign } from '../types.ts';

export const MIN_BLOCK_WIDTH_PERCENT = 10;
export const MAX_BLOCK_WIDTH_PERCENT = 100;
export const DEFAULT_BLOCK_WIDTH_PERCENT = 100;
export const DEFAULT_BLOCK_ALIGNMENT: TextAlign = 'center';

export const MIN_BLOCK_HEIGHT_PX = 40;
export const MAX_BLOCK_HEIGHT_PX = 2000;
export const DEFAULT_BLOCK_MIN_HEIGHT_PX = 0;

export type ResizeEdge = 'left' | 'right';
export type ResizeAxis = 'horizontal' | 'vertical' | 'both';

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
  align?: TextAlign;
}

export interface CalculateResizedHeightPxParams {
  startHeightPx: number;
  deltaY: number;
}

export interface ResolveBlockLayoutStyleOptions {
  applyWidth?: boolean;
}

/**
 * Options for {@link isLayoutResizableComponent}. Cells opt into `allowDerivedWidth`
 * because a resize drag replaces their flex-derived width with a stored one.
 */
export interface LayoutResizableOptions {
  allowDerivedWidth?: boolean;
}

export interface ResizableComponentData {
  type: string;
  props: {
    id: string;
    layout?: unknown;
    [key: string]: unknown;
  };
  readOnly?: Partial<Record<string | number, boolean>>;
}

export interface ResizedComponentData extends ResizableComponentData {
  props: {
    id: string;
    layout: LayoutFieldProps;
    [key: string]: unknown;
  };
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

function isLayoutRecord(value: unknown): value is Partial<LayoutFieldProps> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/**
 * Returns true when a layout opts out of percentage widths and shrinks the block
 * to its own content. Fit blocks are never resizable.
 */
export function isFitContentLayout(layout: unknown): boolean {
  return isLayoutRecord(layout) && layout.fitContent === true;
}

/**
 * Returns true when a layout shares its parent flex row equally with siblings.
 * Grow wins over every stored width so a box can switch modes without losing
 * the percentage it would fall back to.
 */
export function isGrowLayout(layout: unknown): boolean {
  return isLayoutRecord(layout) && layout.grow === true;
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
 * Rounds and clamps an unknown margin percentage value between 0 and 90,
 * returning 0 for invalid, missing, or negative values.
 */
export function clampMarginPercent(value: unknown): number {
  const numeric = toFiniteNumber(value);
  if (numeric === null || numeric <= 0) {
    return 0;
  }

  const rounded = Math.round(numeric);
  return Math.min(90, Math.max(0, rounded));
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

  // Grow blocks share the parent flex row: a zero basis plus flex-grow splits
  // the leftover space evenly, which is the only way three boxes plus gaps fit
  // without percentage rounding leaving a ragged edge.
  if (isGrowLayout(layout)) {
    return {
      widthPercent: MAX_BLOCK_WIDTH_PERCENT,
      align,
      isResized: true,
      style: { flex: '1 1 0%', minWidth: 0 },
    };
  }

  // Fit blocks hug their content, ignore the percentage width slider, and keep
  // their horizontal position through the same auto margins used when resized.
  if (isFitContentLayout(layout)) {
    return {
      widthPercent,
      align,
      isResized: true,
      style: {
        width: 'fit-content',
        maxWidth: '100%',
        ...HORIZONTAL_ALIGN_MARGINS[align],
      },
    };
  }

  if (layout?.marginLeftPercent !== undefined && typeof layout.marginLeftPercent === 'number') {
    const marginLeft = clampMarginPercent(layout.marginLeftPercent);
    return {
      widthPercent,
      align,
      isResized: true,
      style: {
        width: `${String(widthPercent)}%`,
        marginLeft: `${String(marginLeft)}%`,
        marginRight: 'auto',
      },
    };
  }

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
  align,
}: CalculateResizedWidthPercentParams): number {
  const baseWidth = clampWidthPercent(startWidthPercent);

  if (!Number.isFinite(containerWidth) || containerWidth <= 0 || !Number.isFinite(deltaX)) {
    return baseWidth;
  }

  const factor = align === 'center' ? 2 : 1;
  const signedDelta = edge === 'left' ? -deltaX * factor : deltaX * factor;
  const nextWidth = baseWidth + (signedDelta / containerWidth) * 100;

  return clampWidthPercent(nextWidth);
}

/**
 * Rounds and clamps an unknown minHeight value into the supported 40-2000px range,
 * returning 0 (no min-height) for invalid or missing values.
 */
export function clampMinHeightPx(value: unknown): number {
  const numeric = toFiniteNumber(value);
  if (numeric === null || numeric <= 0) {
    return DEFAULT_BLOCK_MIN_HEIGHT_PX;
  }

  const rounded = Math.round(numeric);
  return Math.min(MAX_BLOCK_HEIGHT_PX, Math.max(MIN_BLOCK_HEIGHT_PX, rounded));
}

/**
 * Reads and normalizes the current minHeightPx from a component item's layout props,
 * defaulting to 0 when layout or minHeightPx is missing or invalid.
 */
export function getComponentMinHeightPx(item?: ResizableComponentData | null): number {
  const rawLayout = item?.props.layout;
  if (!isLayoutRecord(rawLayout)) {
    return DEFAULT_BLOCK_MIN_HEIGHT_PX;
  }

  return clampMinHeightPx(rawLayout.minHeightPx);
}

/**
 * Computes the next clamped integer minHeight (px) from a vertical drag delta.
 */
export function calculateResizedHeightPx({
  startHeightPx,
  deltaY,
}: CalculateResizedHeightPxParams): number {
  const base = clampMinHeightPx(startHeightPx === 0 ? MIN_BLOCK_HEIGHT_PX : startHeightPx);

  if (!Number.isFinite(deltaY)) {
    return base;
  }

  const next = base + deltaY;

  if (next < MIN_BLOCK_HEIGHT_PX) {
    return DEFAULT_BLOCK_MIN_HEIGHT_PX;
  }

  return clampMinHeightPx(next);
}

/**
 * Returns a new LayoutFieldProps object with both widthPercent and minHeightPx updated,
 * preserving existing valid padding/alignment (or applying an explicit align override)
 * without mutating the input.
 */
export function withLayoutDimensions(
  layout: unknown,
  widthPercent: number,
  minHeightPx: number,
  align?: TextAlign,
  marginLeftPercent?: number
): LayoutFieldProps {
  const rawLayout = isLayoutRecord(layout) ? layout : undefined;
  const padding =
    typeof rawLayout?.padding === 'string' && rawLayout.padding.trim().length > 0
      ? rawLayout.padding
      : '0px';

  const nextLayout: LayoutFieldProps = {
    padding,
    widthPercent: clampWidthPercent(widthPercent),
    minHeightPx: clampMinHeightPx(minHeightPx),
  };

  // Sections apply their padding through `layout.paddingBox`, so a resize drag
  // must carry it across or the band loses its inner spacing on release.
  if (rawLayout?.paddingBox && typeof rawLayout.paddingBox === 'object') {
    nextLayout.paddingBox = rawLayout.paddingBox;
  }

  if (nextLayout.minHeightPx === DEFAULT_BLOCK_MIN_HEIGHT_PX) {
    delete nextLayout.minHeightPx;
  }

  if (marginLeftPercent !== undefined) {
    nextLayout.marginLeftPercent = clampMarginPercent(marginLeftPercent);
  } else if (typeof rawLayout?.marginLeftPercent === 'number') {
    nextLayout.marginLeftPercent = clampMarginPercent(rawLayout.marginLeftPercent);
  }

  if (align !== undefined) {
    nextLayout.align = resolveBlockAlignment(align);
  } else if (rawLayout?.align !== undefined) {
    nextLayout.align = resolveBlockAlignment(rawLayout.align);
  }

  return nextLayout;
}

/**
 * Returns an immutable copy of a Puck component item with its props.layout
 * updated with new width, height, and optional alignment dimensions for safe dispatch.
 */
export function buildComponentDataWithDimensions(
  item: ResizableComponentData,
  widthPercent: number,
  minHeightPx: number,
  align?: TextAlign,
  marginLeftPercent?: number
): ResizedComponentData {
  return {
    ...item,
    props: {
      ...item.props,
      layout: withLayoutDimensions(
        item.props.layout,
        widthPercent,
        minHeightPx,
        align,
        marginLeftPercent
      ),
    },
  };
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

  if (layout?.minHeightPx !== undefined) {
    const h = clampMinHeightPx(layout.minHeightPx);
    if (h > DEFAULT_BLOCK_MIN_HEIGHT_PX) resolved.minHeightPx = h;
  } else if (fallbackLayout.minHeightPx !== undefined) {
    const h = clampMinHeightPx(fallbackLayout.minHeightPx);
    if (h > DEFAULT_BLOCK_MIN_HEIGHT_PX) resolved.minHeightPx = h;
  }

  if (layout?.marginLeftPercent !== undefined) {
    resolved.marginLeftPercent = clampMarginPercent(layout.marginLeftPercent);
  } else if (fallbackLayout.marginLeftPercent !== undefined) {
    resolved.marginLeftPercent = clampMarginPercent(fallbackLayout.marginLeftPercent);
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
  const legacyPadding =
    typeof layout?.padding === 'string' && layout.padding.trim().length > 0
      ? layout.padding
      : '0px';
  const paddingBox = layout?.paddingBox;
  const paddingStyle: CSSProperties =
    paddingBox && typeof paddingBox === 'object'
      ? {
          paddingTop: `${String(Math.max(0, Math.round(paddingBox.top || 0)))}px`,
          paddingRight: `${String(Math.max(0, Math.round(paddingBox.right || 0)))}px`,
          paddingBottom: `${String(Math.max(0, Math.round(paddingBox.bottom || 0)))}px`,
          paddingLeft: `${String(Math.max(0, Math.round(paddingBox.left || 0)))}px`,
        }
      : {
          paddingTop: legacyPadding,
          paddingBottom: legacyPadding,
        };
  const applyWidth = options?.applyWidth ?? true;

  const minHeightPx = clampMinHeightPx(layout?.minHeightPx);
  const minHeightStyle: CSSProperties =
    minHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX ? { minHeight: `${String(minHeightPx)}px` } : {};

  if (!applyWidth) {
    return {
      ...paddingStyle,
      ...minHeightStyle,
    };
  }

  const { style: widthStyle } = resolveBlockWidthStyle(layout);

  return {
    ...paddingStyle,
    ...widthStyle,
    ...minHeightStyle,
  };
}

/**
 * Detects whether a HeroSlider props object represents a supplied-template HeroSlider
 * rather than the standard CMS layout-wrapped HeroSliderBlock.
 */
export function isTemplateHeroSliderProps(props?: Record<string, unknown> | null): boolean {
  if (!props || typeof props !== 'object') {
    return false;
  }
  if (typeof props.styles === 'object' && props.styles !== null) {
    return true;
  }
  if (typeof props.autoplayDurationMs === 'number') {
    return true;
  }
  if (Array.isArray(props.slides) && props.slides.length > 0) {
    const first: unknown = props.slides[0];
    if (
      typeof first === 'object' &&
      first !== null &&
      ('subtitle' in first || 'buttonText' in first || 'buttonHref' in first || 'image' in first)
    ) {
      return true;
    }
  }
  return false;
}

/**
 * Returns true when a component config or instance defines a layout field or prop,
 * excluding non-layout blocks such as Space and supplied-template HeroSlider nodes.
 */
export function isLayoutResizableComponent(
  fields?: Record<string, unknown> | null,
  item?: ResizableComponentData | null,
  options: LayoutResizableOptions = {}
): boolean {
  if (item?.type === 'HeroSlider' && isTemplateHeroSliderProps(item.props)) {
    return false;
  }
  if (!options.allowDerivedWidth) {
    if (isFitContentLayout(item?.props.layout)) {
      return false;
    }
    // An equal-share box normally derives its width from its siblings, so a
    // width drag would have nothing to write. Cells opt in: the drag rebuilds
    // the layout without `grow`/`fitContent`, turning the cell into a custom
    // width and handing control to the Column's Widths setting.
    if (isGrowLayout(item?.props.layout)) {
      return false;
    }
  }

  // Layouts without a percentage width control are fit-to-content and not resizable.
  const layoutField = fields?.layout;
  if (layoutField && typeof layoutField === 'object') {
    const objectFields = (layoutField as { objectFields?: Record<string, unknown> }).objectFields;
    if (objectFields && !('widthPercent' in objectFields)) {
      return false;
    }
  }

  return Boolean((fields && 'layout' in fields) || (item && 'layout' in item.props));
}

/**
 * Reads and normalizes the current widthPercent from a component item's layout props,
 * defaulting to 100 when layout or widthPercent is missing or invalid.
 */
export function getComponentWidthPercent(item?: ResizableComponentData | null): number {
  const rawLayout = item?.props.layout;
  if (!isLayoutRecord(rawLayout)) {
    return DEFAULT_BLOCK_WIDTH_PERCENT;
  }

  return clampWidthPercent(rawLayout.widthPercent);
}

/**
 * Reads and normalizes the current align from a component item's layout props,
 * defaulting to 'center' when layout or align is missing or invalid.
 */
export function getComponentAlign(item?: ResizableComponentData | null): TextAlign {
  const rawLayout = item?.props.layout;
  if (!isLayoutRecord(rawLayout)) {
    return DEFAULT_BLOCK_ALIGNMENT;
  }

  return resolveBlockAlignment(rawLayout.align);
}

/**
 * Reads and normalizes the current marginLeftPercent from a component item's layout props,
 * returning 0 when layout or marginLeftPercent is missing or invalid.
 */
export function getComponentMarginLeftPercent(item?: ResizableComponentData | null): number {
  const rawLayout = item?.props.layout;
  if (!isLayoutRecord(rawLayout)) {
    return 0;
  }

  return clampMarginPercent(rawLayout.marginLeftPercent);
}

/**
 * Returns a new LayoutFieldProps object with widthPercent updated and existing valid
 * padding/alignment/minHeightPx preserved without mutating the input layout value.
 */
export function withLayoutWidthPercent(layout: unknown, widthPercent: number): LayoutFieldProps {
  const rawLayout = isLayoutRecord(layout) ? layout : undefined;
  const padding =
    typeof rawLayout?.padding === 'string' && rawLayout.padding.trim().length > 0
      ? rawLayout.padding
      : '0px';

  const nextLayout: LayoutFieldProps = {
    padding,
    widthPercent: clampWidthPercent(widthPercent),
  };

  const existingHeight = clampMinHeightPx(rawLayout?.minHeightPx);
  if (existingHeight > DEFAULT_BLOCK_MIN_HEIGHT_PX) {
    nextLayout.minHeightPx = existingHeight;
  }

  if (rawLayout?.align !== undefined) {
    nextLayout.align = resolveBlockAlignment(rawLayout.align);
  }

  return nextLayout;
}

/**
 * Returns an immutable copy of a Puck component item with its props.layout.widthPercent
 * updated for safe dispatch without mutating existing history snapshots.
 */
export function buildComponentDataWithWidthPercent(
  item: ResizableComponentData,
  widthPercent: number
): ResizedComponentData {
  return {
    ...item,
    props: {
      ...item.props,
      layout: withLayoutWidthPercent(item.props.layout, widthPercent),
    },
  };
}
