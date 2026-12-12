import { memo, useMemo, type CSSProperties, type ReactNode } from 'react';
import { BlockWidthAppliedContext } from '@/features/editor/components/block-width-context';
import { type LayoutFieldProps } from '@/features/editor/types';
import {
  DEFAULT_BLOCK_MIN_HEIGHT_PX,
  clampMinHeightPx,
  isFitContentLayout,
  resolveBlockWidthStyle,
} from '@/features/editor/utils/layout-utils';
import { cn } from '@/lib/utils';

type BlockWidthWrapperProps = {
  layout?: Partial<LayoutFieldProps>;
  /** Forces fit-to-content regardless of the stored layout value. */
  fitContent?: boolean;
  /**
   * How the block is positioned inside its parent. `margins` uses auto margins
   * to centre a resized block; `none` lets the block flow as a flex item, which
   * is what Box cells need inside a Column collection.
   */
  alignMode?: 'margins' | 'none';
  dragRef?: ((element: Element | null) => void) | null;
  /**
   * Edit-only floor for the block footprint. Applied after the resolved layout
   * so it also beats the `minWidth: 0` that grow boxes carry.
   */
  minWidthPx?: number;
  minHeightPx?: number;
  className?: string;
  /** Extra root styles, e.g. sticky positioning that must live on the outermost box. */
  style?: CSSProperties;
  children: ReactNode;
};

function toPositivePx(value: number | undefined): number {
  return typeof value === 'number' && Number.isFinite(value) && value > 0 ? value : 0;
}

/**
 * Applies percentage width, horizontal alignment, and optional minHeight at the block render
 * boundary while forwarding Puck's dragRef and marking width as already applied for inner BlockLayouts.
 */
export const BlockWidthWrapper = memo(function BlockWidthWrapper({
  layout,
  fitContent = false,
  alignMode = 'margins',
  dragRef,
  minWidthPx,
  minHeightPx,
  className,
  style: rootStyle,
  children,
}: BlockWidthWrapperProps) {
  const { isResized, mergedStyle } = useMemo(() => {
    const resolvedLayout =
      fitContent && !isFitContentLayout(layout) ? { ...layout, fitContent: true } : layout;
    const { isResized: nextIsResized, style } = resolveBlockWidthStyle(resolvedLayout);
    const storedMinHeightPx = clampMinHeightPx(resolvedLayout?.minHeightPx);
    // A cell floor never shrinks a taller height the user set themselves.
    const effectiveMinHeightPx = Math.max(storedMinHeightPx, toPositivePx(minHeightPx));
    const heightStyle =
      effectiveMinHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX
        ? { minHeight: `${String(effectiveMinHeightPx)}px` }
        : {};
    const positiveMinWidthPx = toPositivePx(minWidthPx);
    const widthStyle =
      positiveMinWidthPx > 0 ? { minWidth: `${String(positiveMinWidthPx)}px` } : {};
    const alignStyle =
      alignMode === 'none' ? { marginLeft: undefined, marginRight: undefined } : {};

    return {
      isResized: nextIsResized,
      mergedStyle: {
        ...style,
        ...alignStyle,
        ...heightStyle,
        ...widthStyle,
        ...rootStyle,
      },
    };
  }, [layout, fitContent, alignMode, minWidthPx, minHeightPx, rootStyle]);

  return (
    <div
      ref={dragRef ?? undefined}
      style={mergedStyle}
      className={cn(!isResized && 'w-full', 'min-w-0', className)}
    >
      <BlockWidthAppliedContext.Provider value={true}>{children}</BlockWidthAppliedContext.Provider>
    </div>
  );
});
