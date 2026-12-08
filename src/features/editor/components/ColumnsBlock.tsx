import { type CSSProperties, type RefObject, useLayoutEffect, useRef, useState } from 'react';
import { createUsePuck, type PuckContext, type SlotComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { ColumnsBlockToolbar } from '@/features/editor/components/ColumnsBlockToolbar';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useColumnsActions } from '@/features/editor/hooks/useColumnsActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import {
  COLUMNS_ROW_SLOT_KEYS,
  type ColumnsAlignItems,
  type ColumnsCount,
  type ColumnsRowSlotKey,
  type LayoutFieldProps,
} from '@/features/editor/types';
import {
  COLUMNS_STEP_LG_MAX_TRACKS,
  COLUMNS_STEP_MD_MAX_TRACKS,
  DEFAULT_COLUMNS_GAP,
  buildGridTemplateColumns,
  buildStepTemplate,
  clampColumnCount,
  clampRowCount,
  countColumnItems,
  countGridTracks,
  getRowLengths,
  normalizeColumnRatios,
  readRowSlots,
} from '@/features/editor/utils/columns-utils';
import { cn } from '@/lib/utils';

const usePuckState = createUsePuck();

/**
 * Empty bands still need a real drop target. Kept short so an empty Columns
 * block reads as a row of cards instead of a tall empty slab, and so the block
 * can be resized down close to its content height.
 */
const ROW_MIN_EMPTY_HEIGHT = 40;

type ColumnsRowSlotProps = Partial<Record<ColumnsRowSlotKey, SlotComponent>>;

type ColumnsBlockProps = {
  id: string;
  puck: PuckContext;
  columnCount: ColumnsCount;
  columnRatios?: number[];
  gap: number;
  alignItems: ColumnsAlignItems;
  rows: number;
  layout?: Partial<LayoutFieldProps>;
} & ColumnsRowSlotProps;

type ColumnsRenderProps = Omit<ColumnsBlockProps, 'id' | 'puck'>;

function resolveGap(gap: number): number {
  return typeof gap === 'number' && Number.isFinite(gap) ? gap : DEFAULT_COLUMNS_GAP;
}

function getRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/**
 * Ratio-driven CSS grid. The authored template and the stepped templates live
 * in custom properties so the container queries in `index.css` can swap them
 * without fighting an inline style.
 */
function buildColumnsGridStyle(
  count: number,
  ratios: readonly number[],
  gap: number,
  alignItems: ColumnsAlignItems
): CSSProperties {
  const template = buildGridTemplateColumns(ratios);

  return {
    '--puck-columns-template': template,
    '--puck-columns-step-lg': buildStepTemplate(count, COLUMNS_STEP_LG_MAX_TRACKS, template),
    '--puck-columns-step-md': buildStepTemplate(count, COLUMNS_STEP_MD_MAX_TRACKS, template),
    '--puck-columns-gap': `${String(gap)}px`,
    alignItems,
  } as CSSProperties;
}

function buildRowsStyle(gap: number): CSSProperties {
  return { '--puck-columns-gap': `${String(gap)}px` } as CSSProperties;
}

/**
 * Resolves how many tracks the grid currently renders. The empty-band card
 * frames are only meaningful while the resolved tracks match the authored
 * column count, because stepped layouts wrap into more than one row per band.
 */
function useResolvedTrackCount(ref: RefObject<HTMLElement | null>, count: number): number | null {
  const [tracks, setTracks] = useState<number | null>(null);

  useLayoutEffect(() => {
    const container = ref.current;
    const grid = container?.querySelector<HTMLElement>('.puck-columns-grid');
    if (!container || !grid) {
      setTracks(null);
      return;
    }

    const measure = () => {
      const view = grid.ownerDocument.defaultView;
      if (!view) return;
      setTracks(countGridTracks(view.getComputedStyle(grid).gridTemplateColumns));
    };

    measure();

    if (typeof ResizeObserver === 'undefined') {
      return;
    }

    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => {
      observer.disconnect();
    };
  }, [ref, count]);

  return tracks;
}

/** Published output: plain bands with no editor chrome. */
function ColumnsPublic({
  columnCount,
  columnRatios,
  gap,
  alignItems,
  rows,
  layout,
  ...rowSlots
}: ColumnsRenderProps) {
  const count = clampColumnCount(columnCount);
  const ratios = normalizeColumnRatios(columnRatios, count);
  const resolvedGap = resolveGap(gap);
  const rowCount = clampRowCount(rows);
  const gridStyle = buildColumnsGridStyle(count, ratios, resolvedGap, alignItems);

  return (
    <BlockLayout layout={layout}>
      <div style={{ containerType: 'inline-size' }}>
        <div className="puck-columns-rows" style={buildRowsStyle(resolvedGap)}>
          {Array.from({ length: rowCount }, (_, index) => {
            const key = COLUMNS_ROW_SLOT_KEYS[index];
            if (!key) return null;

            const Row = rowSlots[key];
            return Row ? <Row key={key} className="puck-columns-grid" style={gridStyle} /> : null;
          })}
        </div>
      </div>
    </BlockLayout>
  );
}

type ColumnCardFramesProps = {
  count: number;
  ratios: number[];
  gap: number;
};

/**
 * Editor-only affordance for an empty row band: one dashed card per grid track.
 * It is purely visual and `pointer-events-none`, so Puck's band dropzone
 * underneath keeps owning the drop, click, and drag targets.
 */
function ColumnCardFrames({ count, ratios, gap }: ColumnCardFramesProps) {
  return (
    <div
      aria-hidden="true"
      className="puck-columns-frames pointer-events-none absolute inset-0"
      style={
        {
          '--puck-columns-template': buildGridTemplateColumns(ratios),
          '--puck-columns-gap': `${String(gap)}px`,
        } as CSSProperties
      }
    >
      {Array.from({ length: count }, (_, index) => (
        <div
          key={`column-frame-${String(index)}`}
          className="rounded-md border border-dashed border-slate-300/90 bg-white/90"
        />
      ))}
    </div>
  );
}

/** Editor output: row bands, empty-band frames, and the block toolbar. */
function ColumnsEditor({
  id,
  puck,
  columnCount,
  columnRatios,
  gap,
  alignItems,
  rows,
  layout,
}: ColumnsBlockProps) {
  const count = clampColumnCount(columnCount);
  const rowCount = clampRowCount(rows);
  const ratios = normalizeColumnRatios(columnRatios, count);
  const resolvedGap = resolveGap(gap);
  const gridStyle = buildColumnsGridStyle(count, ratios, resolvedGap, alignItems);

  const rootRef = useRef<HTMLDivElement>(null);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const actions = useColumnsActions(id);

  const [announcement, setAnnouncement] = useState('');

  const liveProps = usePuckState((state) => state.getItemById(id)?.props as unknown);
  const rowLengths = getRowLengths(readRowSlots(getRecord(liveProps)));

  const resolvedTracks = useResolvedTrackCount(rootRef, count);
  const tracksAlign = resolvedTracks === null || resolvedTracks === count;

  const runAction = (message: string, action: () => void) => {
    action();
    setAnnouncement(message);
  };

  return (
    <>
      <BlockLayout layout={layout}>
        <div ref={rootRef} style={{ containerType: 'inline-size' }}>
          <div className="puck-columns-rows" style={buildRowsStyle(resolvedGap)}>
            {Array.from({ length: rowCount }, (_, index) => {
              const zone = COLUMNS_ROW_SLOT_KEYS[index];
              if (!zone) return null;

              const isEmpty = (rowLengths[index] ?? 0) === 0;
              const showFrames = isEmpty && tracksAlign;

              return (
                <div key={zone} className="relative">
                  <PuckSlot
                    puck={puck}
                    zone={zone}
                    className={cn('puck-columns-grid', showFrames && 'puck-columns-band-framed')}
                    style={gridStyle}
                    minEmptyHeight={ROW_MIN_EMPTY_HEIGHT}
                  />
                  {showFrames ? (
                    <ColumnCardFrames count={count} ratios={ratios} gap={resolvedGap} />
                  ) : null}
                </div>
              );
            })}
          </div>
        </div>
      </BlockLayout>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Column layout"
        label="Columns"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <ColumnsBlockToolbar
          columnCount={count}
          ratios={ratios}
          gap={resolvedGap}
          columnItemCounts={Array.from({ length: count }, (_, index) =>
            countColumnItems(rowLengths, index)
          )}
          onAddColumn={() => {
            runAction(`Column added. ${String(count + 1)} columns.`, actions.addColumn);
          }}
          onRemoveLastColumn={() => {
            runAction(`Column removed. ${String(count - 1)} columns.`, actions.removeLastColumn);
          }}
          onMoveColumn={(from, to) => {
            runAction(`Column moved to position ${String(to + 1)}.`, () => {
              actions.moveColumnTo(from, to);
            });
          }}
          onRemoveColumn={(index) => {
            runAction(`Column removed. ${String(count - 1)} columns.`, () => {
              actions.removeColumnAt(index);
            });
          }}
          onSelectPreset={actions.setColumnRatios}
          onGapChange={actions.setGap}
        />
      </FloatingBlockToolbar>

      <p role="status" aria-live="polite" className="sr-only">
        {announcement}
      </p>
    </>
  );
}

/**
 * Columns block: a ratio-driven grid with explicit row bands. Every band shares
 * the column count, widths, gap, and alignment, so adding a row adds one cell
 * per column.
 */
export function ColumnsBlock({ puck, ...props }: ColumnsBlockProps) {
  if (!puck.isEditing) {
    return <ColumnsPublic {...props} />;
  }

  return <ColumnsEditor puck={puck} {...props} />;
}
