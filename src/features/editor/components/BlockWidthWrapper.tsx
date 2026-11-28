import { type ReactNode } from 'react';
import { BlockWidthAppliedContext } from '@/features/editor/components/block-width-context';
import { type LayoutFieldProps } from '@/features/editor/types';
import { resolveBlockWidthStyle } from '@/features/editor/utils/layout-utils';
import { cn } from '@/lib/utils';

type BlockWidthWrapperProps = {
  layout?: Partial<LayoutFieldProps>;
  dragRef?: ((element: Element | null) => void) | null;
  className?: string;
  children: ReactNode;
};

/**
 * Applies percentage width and horizontal alignment at the block render boundary while
 * forwarding Puck's dragRef and marking width as already applied for inner BlockLayouts.
 */
export function BlockWidthWrapper({
  layout,
  dragRef,
  className,
  children,
}: BlockWidthWrapperProps) {
  const { isResized, style } = resolveBlockWidthStyle(layout);

  return (
    <div
      ref={dragRef ?? undefined}
      style={style}
      className={cn(!isResized && 'w-full', 'min-w-0', className)}
    >
      <BlockWidthAppliedContext.Provider value={true}>{children}</BlockWidthAppliedContext.Provider>
    </div>
  );
}
