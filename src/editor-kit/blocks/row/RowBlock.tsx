import { useRef } from 'react';
import { type PuckContext, type SlotComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import {
  resolveFlexResponsiveProps,
  resolveResponsiveVisibilityClass,
} from '@/features/editor/utils/responsive-utils';
import type { ColumnsAlignItems, FlexProps, RowProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';
import { RowBlockToolbar } from '@/editor-kit/blocks/row/RowBlockToolbar';

type RowContentProps = Omit<FlexProps, 'items'> & {
  items?: SlotComponent;
};

type RowBlockComponentProps = RowContentProps & {
  id: string;
  puck: PuckContext;
};

const JUSTIFY_CLASS: Record<RowProps['justify'], string> = {
  start: 'justify-start',
  center: 'justify-center',
  end: 'justify-end',
  between: 'justify-between',
};

const ALIGN_CLASS: Record<ColumnsAlignItems, string> = {
  start: 'items-start',
  center: 'items-center',
  end: 'items-end',
  stretch: 'items-stretch',
  between: 'items-stretch',
};

function resolveGap(gap: unknown): number {
  if (typeof gap !== 'number' || !Number.isFinite(gap)) return 16;
  return Math.min(64, Math.max(0, Math.round(gap)));
}

function rowClass(
  direction: RowProps['direction'],
  justify: RowProps['justify'],
  alignItems: ColumnsAlignItems
): string {
  const directionClass = direction === 'column' ? 'flex-col' : 'cms-row flex-row flex-wrap';
  return `flex ${directionClass} ${JUSTIFY_CLASS[justify]} ${ALIGN_CLASS[alignItems]}`;
}

function RowBlockPublic({
  items,
  layout,
  direction,
  justify,
  alignItems,
  gap,
  responsive,
}: RowContentProps) {
  const resolvedGap = resolveGap(gap);
  const Items = items;
  const responsiveFlex = resolveFlexResponsiveProps(direction, resolvedGap, justify, responsive);
  const visibilityClass = resolveResponsiveVisibilityClass(responsive, false);

  return (
    <BlockLayout layout={layout} className={visibilityClass || undefined}>
      {Items ? (
        <Items
          className={cn(rowClass(direction, justify, alignItems), responsiveFlex.className)}
          style={{ gap: `${String(resolvedGap)}px`, ...responsiveFlex.style }}
        />
      ) : null}
    </BlockLayout>
  );
}

function RowBlockEditor({
  id,
  puck,
  layout,
  direction,
  justify,
  alignItems,
  gap,
  responsive,
}: Omit<RowBlockComponentProps, 'puck'> & { puck: PuckContext }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const resolvedGap = resolveGap(gap);
  const responsiveFlex = resolveFlexResponsiveProps(direction, resolvedGap, justify, responsive);

  return (
    <>
      <div ref={rootRef} className="min-w-0">
        <BlockLayout layout={layout}>
          <PuckSlot
            puck={puck}
            zone="items"
            className={cn(rowClass(direction, justify, alignItems), responsiveFlex.className)}
            style={{ gap: `${String(resolvedGap)}px`, ...responsiveFlex.style }}
            minEmptyHeight={40}
          />
        </BlockLayout>
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Row settings"
        label="Row & Stack"
        componentId={id}
      >
        <RowBlockToolbar
          direction={direction}
          justify={justify}
          alignItems={alignItems}
          gap={resolvedGap}
          onChange={(patch) => {
            updateProps(patch);
          }}
        />
      </FloatingBlockToolbar>
    </>
  );
}

/**
 * Row & Stack: a plain wrapping flex container. Direction, justification,
 * cross-axis alignment and gap only; structure and reordering come from the
 * floating toolbar's standard actions.
 */
export function RowBlock({ puck, ...props }: RowBlockComponentProps) {
  if (!puck.isEditing) {
    return <RowBlockPublic {...props} />;
  }
  return <RowBlockEditor puck={puck} {...props} />;
}
