import { type ReactNode } from 'react';
import {
  BlockWidthAppliedContext,
  useBlockWidthApplied,
} from '@/features/editor/components/block-width-context';
import { type LayoutFieldProps } from '@/features/editor/types';
import {
  resolveBlockLayoutStyle,
  resolveBlockWidthStyle,
} from '@/features/editor/utils/layout-utils';
import { cn } from '@/lib/utils';

type BlockLayoutProps = {
  layout?: Partial<LayoutFieldProps>;
  className?: string;
  children: ReactNode;
};

export function BlockLayout({ layout, className, children }: BlockLayoutProps) {
  const isWidthHandledByWrapper = useBlockWidthApplied();
  const { isResized } = resolveBlockWidthStyle(layout);
  const style = resolveBlockLayoutStyle(layout, { applyWidth: !isWidthHandledByWrapper });
  const mergedClassName = cn((isWidthHandledByWrapper || !isResized) && 'w-full', className);

  return (
    <div style={style} className={mergedClassName || undefined}>
      <BlockWidthAppliedContext.Provider value={false}>
        {children}
      </BlockWidthAppliedContext.Provider>
    </div>
  );
}
