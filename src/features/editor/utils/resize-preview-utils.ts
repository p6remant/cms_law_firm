import { DEFAULT_BLOCK_MIN_HEIGHT_PX } from './layout-utils.ts';

export const RESIZE_PREVIEW_STYLE_PROPS = [
  'width',
  'max-width',
  'min-height',
  'margin-left',
  'margin-right',
  'flex',
] as const;

export type ResizePreviewStyleProp = (typeof RESIZE_PREVIEW_STYLE_PROPS)[number];

export type SavedBlockPreviewStyles = Record<ResizePreviewStyleProp, string>;

export type StyleTargetElement = {
  style: Pick<CSSStyleDeclaration, 'getPropertyValue' | 'setProperty' | 'removeProperty'>;
};

export type BlockResizePreviewValues = {
  widthPercent: number;
  minHeightPx: number;
  marginLeftPercent: number;
  heightLocked: boolean;
  applyMargins: boolean;
};

/**
 * Captures the inline style properties mutated during live resize previews so
 * they can be restored cleanly on drag end, cancel, or unmount.
 */
export function captureBlockPreviewStyles(element: StyleTargetElement): SavedBlockPreviewStyles {
  return {
    width: element.style.getPropertyValue('width'),
    'max-width': element.style.getPropertyValue('max-width'),
    'min-height': element.style.getPropertyValue('min-height'),
    'margin-left': element.style.getPropertyValue('margin-left'),
    'margin-right': element.style.getPropertyValue('margin-right'),
    flex: element.style.getPropertyValue('flex'),
  };
}

/**
 * Applies live inline preview dimensions directly on the target block element,
 * mirroring BlockWidthWrapper and resolveBlockWidthStyle without dispatching to Puck.
 */
export function applyBlockPreviewStyles(
  element: StyleTargetElement,
  values: BlockResizePreviewValues
): void {
  element.style.removeProperty('flex');
  element.style.removeProperty('max-width');
  element.style.setProperty('width', `${String(values.widthPercent)}%`);

  if (values.applyMargins) {
    element.style.setProperty('margin-left', `${String(values.marginLeftPercent)}%`);
    element.style.setProperty('margin-right', 'auto');
  }

  if (!values.heightLocked) {
    if (values.minHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX) {
      element.style.setProperty('min-height', `${String(values.minHeightPx)}px`);
    } else {
      element.style.removeProperty('min-height');
    }
  }
}

/**
 * Restores previously captured inline preview style properties on the target element.
 */
export function restoreBlockPreviewStyles(
  element: StyleTargetElement,
  saved: SavedBlockPreviewStyles
): void {
  for (const prop of RESIZE_PREVIEW_STYLE_PROPS) {
    const value = saved[prop];
    if (value.length > 0) {
      element.style.setProperty(prop, value);
    } else {
      element.style.removeProperty(prop);
    }
  }
}
