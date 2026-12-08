import { useRef } from 'react';
import { type PuckContext, type SlotComponent, useGetPuck } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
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
};

function resolveGap(gap: unknown): number {
  if (typeof gap !== 'number' || !Number.isFinite(gap)) return 16;
  return Math.min(64, Math.max(0, Math.round(gap)));
}

function rowClass(
  direction: RowProps['direction'],
  justify: RowProps['justify'],
  alignItems: ColumnsAlignItems,
  distribution: RowProps['distribution']
): string {
  if (distribution === 'zones' && direction === 'row') {
    return `grid grid-cols-[1fr_auto_1fr] ${ALIGN_CLASS[alignItems]}`;
  }
  const directionClass = direction === 'column' ? 'flex-col' : 'flex-row flex-wrap';
  return `flex ${directionClass} ${JUSTIFY_CLASS[justify]} ${ALIGN_CLASS[alignItems]}`;
}

function RowBlockPublic({
  items,
  layout,
  direction,
  justify,
  alignItems,
  distribution,
  sticky,
  gap,
}: RowContentProps) {
  const resolvedGap = resolveGap(gap);
  const Items = items;

  return (
    <BlockLayout
      layout={layout}
      className={cn(sticky && 'sticky top-0 z-40 bg-white/95 backdrop-blur')}
    >
      {Items ? (
        <Items
          className={rowClass(direction, justify, alignItems, distribution)}
          style={{ gap: `${String(resolvedGap)}px` }}
        />
      ) : null}
    </BlockLayout>
  );
}

function getZoneChildCount(puck: ReturnType<ReturnType<typeof useGetPuck>>, zone: string): number {
  const state = puck.appState as unknown as {
    indexes?: { zones?: Record<string, { contentIds: string[] } | undefined> };
  };
  return state.indexes?.zones?.[zone]?.contentIds.length ?? 0;
}

function RowBlockEditor({
  id,
  puck,
  layout,
  direction,
  justify,
  alignItems,
  distribution,
  sticky,
  gap,
}: Omit<RowBlockComponentProps, 'puck'> & { puck: PuckContext }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const getPuck = useGetPuck();
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const resolvedGap = resolveGap(gap);

  const addColumn = () => {
    const live = getPuck();
    const zone = `${id}:items`;
    live.dispatch({
      type: 'insert',
      componentType: 'ColumnBlock',
      destinationZone: zone,
      destinationIndex: getZoneChildCount(live, zone),
    });
  };

  const duplicateLastColumn = () => {
    const live = getPuck();
    const zone = `${id}:items`;
    const count = getZoneChildCount(live, zone);
    if (count === 0) {
      addColumn();
      return;
    }
    live.dispatch({
      type: 'duplicate',
      sourceIndex: count - 1,
      sourceZone: zone,
      recordHistory: true,
    });
  };

  return (
    <>
      <div
        ref={rootRef}
        className={cn('min-w-0', sticky && 'sticky top-0 z-40 bg-white/95 backdrop-blur')}
      >
        <BlockLayout layout={layout}>
          <PuckSlot
            puck={puck}
            zone="items"
            className={rowClass(direction, justify, alignItems, distribution)}
            style={{ gap: `${String(resolvedGap)}px` }}
            minEmptyHeight={40}
          />
        </BlockLayout>
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Row settings"
        label="Row / Stack"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <RowBlockToolbar
          direction={direction}
          justify={justify}
          alignItems={alignItems}
          gap={resolvedGap}
          distribution={distribution}
          sticky={sticky}
          onChange={(patch) => {
            updateProps(patch);
          }}
          onAddColumn={addColumn}
          onDuplicateColumn={duplicateLastColumn}
        />
      </FloatingBlockToolbar>
    </>
  );
}

/**
 * 1D horizontal / vertical layout primitive. Auto distribution uses
 * justify-between so removing a child re-spaces the rest; Zones preserves three
 * left/center/right tracks for navbars that need a fixed middle.
 */
export function RowBlock({ puck, ...props }: RowBlockComponentProps) {
  if (!puck.isEditing) {
    return <RowBlockPublic {...props} />;
  }
  return <RowBlockEditor puck={puck} {...props} />;
}
