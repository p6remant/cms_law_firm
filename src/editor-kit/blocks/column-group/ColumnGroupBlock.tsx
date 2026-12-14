import { useRef } from 'react';
import { createUsePuck, type PuckContext, type SlotComponent, useGetPuck } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import {
  resolveFlexResponsiveProps,
  resolveResponsiveVisibilityClass,
} from '@/features/editor/utils/responsive-utils';
import type {
  ColumnGroupBlockProps,
  ColumnGroupWidthMode,
  ColumnsAlignItems,
  RowProps,
} from '@/features/editor/types';
import { cn } from '@/lib/utils';
import { ColumnGroupToolbar } from '@/editor-kit/blocks/column-group/ColumnGroupToolbar';
import { findSlotIds } from '@/editor-kit/blocks/column-group/column-group-zone';
import {
  resolveColumnWidthMode,
  sharedWidthPercent,
  withCustomBoxWidth,
  withEqualBoxWidth,
} from '@/editor-kit/blocks/column/box-width';

type ColumnGroupContentProps = Omit<ColumnGroupBlockProps, 'items'> & {
  items?: SlotComponent;
};

type ColumnGroupBlockComponentProps = ColumnGroupContentProps & {
  id: string;
  puck: PuckContext;
};

const usePuckSelector = createUsePuck();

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

function groupClass(
  justify: RowProps['justify'],
  alignItems: ColumnsAlignItems,
  direction: RowProps['direction'],
  stackOnMobile?: boolean
): string {
  if (direction === 'column') {
    return cn('flex flex-col', JUSTIFY_CLASS[justify], ALIGN_CLASS[alignItems]);
  }
  return cn(
    'flex flex-wrap',
    JUSTIFY_CLASS[justify],
    ALIGN_CLASS[alignItems],
    stackOnMobile === true && 'cms-stack-mobile'
  );
}

function ColumnGroupPublic({
  items,
  layout,
  direction,
  justify,
  alignItems,
  gap,
  stackOnMobile,
  responsive,
}: ColumnGroupContentProps) {
  const Items = items;
  const resolvedGap = resolveGap(gap);
  const responsiveFlex = resolveFlexResponsiveProps(direction, resolvedGap, justify, responsive);
  const visibilityClass = resolveResponsiveVisibilityClass(responsive, false);

  return (
    <BlockLayout layout={layout} className={visibilityClass || undefined}>
      {Items ? (
        <Items
          className={cn(
            groupClass(justify, alignItems, direction, stackOnMobile),
            responsiveFlex.className
          )}
          style={{ gap: `${String(resolvedGap)}px`, ...responsiveFlex.style }}
        />
      ) : null}
    </BlockLayout>
  );
}

type LivePuck = ReturnType<ReturnType<typeof useGetPuck>>;

/**
 * Cell ids of this collection's `items` slot. Reads the stored page data, not
 * `appState.indexes`, which Puck strips from the public app state.
 */
function getZoneIds(puck: LivePuck, zone: string): string[] {
  const [nodeId, slotName] = zone.split(':');
  if (!nodeId || !slotName) return [];

  return findSlotIds(puck.appState.data, nodeId, slotName);
}

function readLayout(props: unknown): Record<string, unknown> {
  if (typeof props !== 'object' || props === null) return {};
  const layout = (props as { layout?: unknown }).layout;
  return typeof layout === 'object' && layout !== null ? (layout as Record<string, unknown>) : {};
}

function ColumnGroupEditor({
  id,
  puck,
  layout,
  direction,
  justify,
  alignItems,
  gap,
  stackOnMobile,
  responsive,
}: Omit<ColumnGroupBlockComponentProps, 'puck'> & { puck: PuckContext }) {
  const rootRef = useRef<HTMLDivElement>(null);
  const getPuck = useGetPuck();
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const resolvedGap = resolveGap(gap);
  const responsiveFlex = resolveFlexResponsiveProps(direction, resolvedGap, justify, responsive);
  const zone = `${id}:items`;

  // The selector must return a primitive: a fresh array on every store read
  // would make the block re-render forever.
  const widthMode = usePuckSelector((state) => {
    const ids = getZoneIds(state, zone);
    return resolveColumnWidthMode(
      ids.map((childId) => readLayout(state.getItemById(childId)?.props))
    );
  });

  /**
   * Appends a cell. Equal collections get the default growing box straight from
   * the component defaults; Custom collections swap the new box to fit-content
   * without adding a second history entry.
   */
  const addCell = () => {
    const live = getPuck();
    const childIds = getZoneIds(live, zone);
    const destinationIndex = childIds.length;

    live.dispatch({
      type: 'insert',
      componentType: 'ColumnBlock',
      destinationZone: zone,
      destinationIndex,
    });

    if (widthMode === 'equal') return;

    const inserted = getZoneIds(live, zone);
    const newId = inserted[destinationIndex];
    if (!newId) return;
    const selector = live.getSelectorForId(newId);
    const item = live.getItemById(newId);
    if (!selector || !item) return;
    const itemProps = item.props as Record<string, unknown>;
    live.dispatch({
      type: 'replace',
      destinationIndex: selector.index,
      destinationZone: selector.zone,
      data: {
        ...item,
        props: {
          ...itemProps,
          id: newId,
          layout: { ...readLayout(item.props), grow: false, fitContent: true },
        },
      },
      recordHistory: false,
    });
  };

  /**
   * Bulk width setters for the boxes in this collection. Each replace is
   * dispatched without history except the last, so one Ctrl+Z reverts the whole
   * distribution instead of one box at a time.
   */
  const distributeWidths = (mode: ColumnGroupWidthMode) => {
    const live = getPuck();
    const childIds = getZoneIds(live, zone);
    if (childIds.length === 0) return;

    const shared = sharedWidthPercent(childIds.length);

    childIds.forEach((childId, index) => {
      const selector = live.getSelectorForId(childId);
      const item = live.getItemById(childId);
      if (!selector || !item) return;

      const childProps = item.props as Record<string, unknown>;
      const childLayout = readLayout(item.props);
      const nextLayout =
        mode === 'equal' ? withEqualBoxWidth(childLayout) : withCustomBoxWidth(childLayout, shared);

      live.dispatch({
        type: 'replace',
        destinationIndex: selector.index,
        destinationZone: selector.zone,
        data: {
          ...item,
          props: { ...childProps, id: childId, layout: nextLayout },
        },
        recordHistory: index === childIds.length - 1,
      });
    });
  };

  return (
    <>
      <div ref={rootRef} className="min-w-0">
        <BlockLayout layout={layout}>
          <PuckSlot
            puck={puck}
            zone="items"
            className={cn(
              groupClass(justify, alignItems, direction, stackOnMobile),
              responsiveFlex.className
            )}
            style={{ gap: `${String(resolvedGap)}px`, ...responsiveFlex.style }}
            minEmptyHeight={48}
          />
        </BlockLayout>
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Column settings"
        label="Column"
        componentId={id}
      >
        <ColumnGroupToolbar
          widthMode={widthMode}
          onAddCell={addCell}
          onWidthModeChange={distributeWidths}
        />
      </FloatingBlockToolbar>
    </>
  );
}

/**
 * Column collection: a wrapping flex container that holds Box cells. Boxes own
 * their alignment and width; this block only adds cells and switches the
 * collection between equal shares and per-box widths.
 */
export function ColumnGroupBlock({ puck, ...props }: ColumnGroupBlockComponentProps) {
  if (!puck.isEditing) {
    return <ColumnGroupPublic {...props} />;
  }
  return <ColumnGroupEditor puck={puck} {...props} />;
}
