import { type ReactNode } from 'react';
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
  dragRef?: ((element: Element | null) => void) | null;
  className?: string;
  children: ReactNode;
};

/**
 * Applies percentage width, horizontal alignment, and optional minHeight at the block render
 * boundary while forwarding Puck's dragRef and marking width as already applied for inner BlockLayouts.
 */
export function BlockWidthWrapper({
  layout,
  fitContent = false,
  dragRef,
  className,
  children,
}: BlockWidthWrapperProps) {
  const resolvedLayout =
    fitContent && !isFitContentLayout(layout) ? { ...layout, fitContent: true } : layout;
  const { isResized, style } = resolveBlockWidthStyle(resolvedLayout);
  const minHeightPx = clampMinHeightPx(resolvedLayout?.minHeightPx);
  const heightStyle =
    minHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX ? { minHeight: `${String(minHeightPx)}px` } : {};

  return (
    <div
      ref={dragRef ?? undefined}
      style={{ ...style, ...heightStyle }}
      className={cn(!isResized && 'w-full', 'min-w-0', className)}
    >
      <BlockWidthAppliedContext.Provider value={true}>{children}</BlockWidthAppliedContext.Provider>
    </div>
  );
}
