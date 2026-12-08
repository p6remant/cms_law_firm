import {
  type CSSProperties,
  type RefObject,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { ArrowLeft, ArrowRight, GripVertical, MoreHorizontal, Trash2 } from 'lucide-react';
import {
  createUsePuck,
  registerOverlayPortal,
  type PuckContext,
  type SlotComponent,
} from '@puckeditor/core';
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
 * block reads as a row of cards (header + body) instead of a tall empty slab.
 */
const ROW_MIN_EMPTY_HEIGHT = 80;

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

const MENU_ITEM_CLASS =
  'flex w-full items-center gap-2 rounded px-2 py-1.5 text-left text-xs text-slate-700 transition hover:bg-slate-100 focus-visible:bg-slate-100 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent';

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
 * Resolves how many tracks the grid currently renders. The header strip is
 * only meaningful while the resolved tracks match the authored column count,
 * because stepped layouts wrap into more than one row per band.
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

type ColumnMenuProps = {
  index: number;
  count: number;
  itemCount: number;
  onMoveLeft: () => void;
  onMoveRight: () => void;
  onRemove: () => void;
  onClose: () => void;
};

/** Per-column actions. Rendered inside the header strip's overlay portal. */
function ColumnMenu({
  index,
  count,
  itemCount,
  onMoveLeft,
  onMoveRight,
  onRemove,
  onClose,
}: ColumnMenuProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);
  const [confirming, setConfirming] = useState(false);

  useEffect(() => {
    onCloseRef.current = onClose;
  });

  useEffect(() => {
    const panel = panelRef.current;
    panel?.querySelector<HTMLButtonElement>('[role="menuitem"]:not(:disabled)')?.focus();

    const doc = panel?.ownerDocument ?? document;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && panel?.parentElement?.contains(target)) return;
      onCloseRef.current();
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onCloseRef.current();
      }
    };

    doc.addEventListener('pointerdown', handlePointerDown, true);
    doc.addEventListener('keydown', handleKeyDown, true);

    return () => {
      doc.removeEventListener('pointerdown', handlePointerDown, true);
      doc.removeEventListener('keydown', handleKeyDown, true);
    };
  }, []);

  return (
    <div
      ref={panelRef}
      role="menu"
      aria-label={`Column ${String(index + 1)} options`}
      data-column-menu-panel="true"
      onClick={(event) => {
        // Keep the canvas from clearing the selection while the menu is used.
        event.stopPropagation();
      }}
      className="absolute top-full right-0 z-50 mt-1 w-56 rounded-md border border-slate-200 bg-white p-1 shadow-lg"
    >
      {confirming ? (
        <div className="rounded bg-red-50 p-2 text-xs text-red-700">
          <p className="font-semibold">Delete column {index + 1}?</p>
          <p className="mt-0.5 text-red-600">
            {itemCount} block{itemCount === 1 ? '' : 's'} will be removed. Undo with Ctrl+Z.
          </p>
          <div className="mt-2 flex justify-end gap-1">
            <button
              type="button"
              autoFocus
              onClick={() => {
                setConfirming(false);
              }}
              className="rounded px-2 py-1 text-xs font-medium text-slate-600 hover:bg-white"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={onRemove}
              className="rounded bg-red-600 px-2 py-1 text-xs font-semibold text-white hover:bg-red-700"
            >
              Delete
            </button>
          </div>
        </div>
      ) : (
        <>
          <button
            type="button"
            role="menuitem"
            disabled={index === 0}
            onClick={() => {
              onMoveLeft();
              onClose();
            }}
            className={MENU_ITEM_CLASS}
          >
            <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
            Move column left
          </button>
          <button
            type="button"
            role="menuitem"
            disabled={index >= count - 1}
            onClick={() => {
              onMoveRight();
              onClose();
            }}
            className={MENU_ITEM_CLASS}
          >
            <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
            Move column right
          </button>
          <div aria-hidden="true" className="my-1 h-px bg-slate-200" />
          <button
            type="button"
            role="menuitem"
            onClick={() => {
              if (itemCount > 0) {
                setConfirming(true);
                return;
              }
              onRemove();
              onClose();
            }}
            className={cn(MENU_ITEM_CLASS, 'text-red-600 hover:bg-red-50')}
          >
            <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
            Delete column
            <span className="ml-auto tabular-nums text-red-400">{itemCount}</span>
          </button>
        </>
      )}
    </div>
  );
}

type ColumnHeaderRowProps = {
  count: number;
  ratios: number[];
  template: string;
  gap: number;
  rowLengths: number[];
  onSelect: () => void;
  onMove: (from: number, to: number) => void;
  onRemove: (index: number) => void;
};

type DragSession = { from: number; pointerId: number; target: number };

/**
 * Editor-only strip of column headers aligned to the grid tracks. It owns the
 * reorder drag and the per-column menu; the grid bands stay plain slots.
 *
 * The strip is always mounted in edit mode, because Puck's canvas clears the
 * block selection on any press that is not inside a component, which used to
 * unmount a hover/selection-gated strip mid-interaction.
 */
function ColumnHeaderRow({
  count,
  ratios,
  template,
  gap,
  rowLengths,
  onSelect,
  onMove,
  onRemove,
}: ColumnHeaderRowProps) {
  const headerRef = useRef<HTMLDivElement>(null);
  const cellRefs = useRef<(HTMLDivElement | null)[]>([]);
  const dragSessionRef = useRef<DragSession | null>(null);

  const [openMenuIndex, setOpenMenuIndex] = useState<number | null>(null);
  const [draggingIndex, setDraggingIndex] = useState<number | null>(null);
  const [dragTarget, setDragTarget] = useState<number | null>(null);
  const [dragGhostX, setDragGhostX] = useState<number | null>(null);

  const latest = useRef({ onMove, onRemove, onSelect, openMenuIndex });
  useEffect(() => {
    latest.current = { onMove, onRemove, onSelect, openMenuIndex };
  });

  // `registerOverlayPortal` stops pointerdown in the capture phase so Puck's
  // drag sensors never see header interactions. That also means React pointer
  // handlers on the handle would never fire, so the reorder drag and the menu
  // trigger are driven by native capture listeners on the header itself.
  useEffect(() => {
    const el = headerRef.current;
    if (!el) return;

    const cleanupPortal = registerOverlayPortal(el, { disableDrag: true });

    const findTarget = (clientX: number, fallback: number) => {
      let best = fallback;
      let bestDistance = Number.POSITIVE_INFINITY;

      for (const cell of cellRefs.current) {
        if (!cell) continue;
        const index = Number.parseInt(cell.dataset.columnIndex ?? '', 10);
        if (!Number.isFinite(index)) continue;

        const rect = cell.getBoundingClientRect();
        const distance = Math.abs(clientX - (rect.left + rect.width / 2));
        if (distance < bestDistance) {
          bestDistance = distance;
          best = index;
        }
      }

      return best;
    };

    const resetDrag = (pointerId?: number) => {
      dragSessionRef.current = null;
      setDragTarget(null);
      setDraggingIndex(null);
      setDragGhostX(null);

      if (pointerId === undefined) return;
      try {
        if (el.hasPointerCapture(pointerId)) {
          el.releasePointerCapture(pointerId);
        }
      } catch {
        // Ignore synthetic pointer events without active capture.
      }
    };

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      // Cross-realm safe: the canvas may be an iframe, so `instanceof Element`
      // is unreliable here. Duck-type `closest` instead.
      if (!target || typeof target.closest !== 'function' || event.button !== 0) return;

      // The menu panel owns its own presses; its buttons need their React
      // handlers, and the panel is excluded from the click guard below.
      if (target.closest('[data-column-menu-panel]')) return;

      const trigger = target.closest('[data-column-menu-trigger]');
      if (trigger) {
        // The button's own `onClick` toggles the menu; pressing it only needs
        // to select the block and keep Puck's drag sensors out.
        event.stopPropagation();
        latest.current.onSelect();
        return;
      }

      const cell = target.closest('[data-column-index]');
      if (!cell) return;

      const from = Number.parseInt(cell.getAttribute('data-column-index') ?? '', 10);
      if (!Number.isFinite(from)) return;

      event.preventDefault();
      event.stopPropagation();
      latest.current.onSelect();

      const rect = el.getBoundingClientRect();
      dragSessionRef.current = { from, pointerId: event.pointerId, target: from };
      setOpenMenuIndex(null);
      setDraggingIndex(from);
      setDragTarget(from);
      setDragGhostX(event.clientX - rect.left);

      try {
        el.setPointerCapture(event.pointerId);
      } catch {
        // Ignore synthetic pointer events without active capture.
      }
    };

    const handlePointerMove = (event: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || event.pointerId !== session.pointerId) return;

      event.stopPropagation();

      const rect = el.getBoundingClientRect();
      setDragGhostX(event.clientX - rect.left);

      const best = findTarget(event.clientX, session.from);
      if (best === session.target) return;

      session.target = best;
      setDragTarget(best);
    };

    const finishDrag = (event: PointerEvent) => {
      const session = dragSessionRef.current;
      if (!session || event.pointerId !== session.pointerId) return;

      event.stopPropagation();
      const { from, target } = session;
      resetDrag(event.pointerId);

      if (target !== from) {
        latest.current.onMove(from, target);
      }
    };

    const cancelDrag = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !dragSessionRef.current) return;
      event.preventDefault();
      event.stopPropagation();
      resetDrag(dragSessionRef.current.pointerId);
    };

    // Puck's canvas deselects on any click whose target is not a component, so
    // header presses are stopped before they reach it. Menu-panel and menu
    // trigger clicks are excluded so their React handlers still run.
    const handleClick = (event: MouseEvent) => {
      const target = event.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;
      if (target.closest('[data-column-menu-panel]')) return;
      if (target.closest('[data-column-menu-trigger]')) return;
      event.stopPropagation();
    };

    el.addEventListener('pointerdown', handlePointerDown, true);
    el.addEventListener('pointermove', handlePointerMove, true);
    el.addEventListener('pointerup', finishDrag, true);
    el.addEventListener('pointercancel', finishDrag, true);
    el.addEventListener('click', handleClick, true);

    const doc = el.ownerDocument;
    doc.addEventListener('keydown', cancelDrag, true);

    return () => {
      cleanupPortal?.();
      el.removeEventListener('pointerdown', handlePointerDown, true);
      el.removeEventListener('pointermove', handlePointerMove, true);
      el.removeEventListener('pointerup', finishDrag, true);
      el.removeEventListener('pointercancel', finishDrag, true);
      el.removeEventListener('click', handleClick, true);
      doc.removeEventListener('keydown', cancelDrag, true);
    };
  }, []);

  const ghostRatio = draggingIndex === null ? null : (ratios[draggingIndex] ?? 0);
  // When the first band is still empty, the strip merges with the card frames
  // below it: no gap, and the header becomes the rounded top of each card.
  const merged = (rowLengths[0] ?? 0) === 0;

  return (
    <div
      ref={headerRef}
      className={cn(
        'puck-columns-header relative grid items-stretch',
        merged ? 'mb-0' : 'mb-1.5',
        draggingIndex !== null && 'cursor-grabbing'
      )}
      style={
        {
          '--puck-columns-template': template,
          '--puck-columns-gap': `${String(gap)}px`,
        } as CSSProperties
      }
    >
      {Array.from({ length: count }, (_, index) => {
        const ratio = ratios[index] ?? 0;
        const menuOpen = openMenuIndex === index;
        const isDragging = draggingIndex === index;
        const isDropTarget =
          draggingIndex !== null && dragTarget === index && draggingIndex !== index;
        const columnItemCount = countColumnItems(rowLengths, index);

        return (
          <div
            key={`column-header-${String(index)}`}
            ref={(node) => {
              cellRefs.current[index] = node;
            }}
            data-column-index={index}
            className={cn(
              'relative flex min-w-0 cursor-grab touch-none items-center gap-1 px-1.5 py-1 text-[11px] transition-colors',
              merged ? 'rounded-t-md border-x border-t border-b-0' : 'rounded-md border',
              isDragging
                ? 'cursor-grabbing border-sky-400 bg-sky-100/80 text-sky-900 opacity-70'
                : isDropTarget
                  ? 'border-sky-500 bg-sky-50 text-sky-900 ring-2 ring-sky-400/50'
                  : 'border-slate-200 bg-white/90 text-slate-600 hover:border-slate-300'
            )}
          >
            <span
              aria-hidden="true"
              data-column-drag-handle={index}
              className="flex h-5 w-4 items-center justify-center rounded text-slate-400"
            >
              <GripVertical className="h-3.5 w-3.5" />
            </span>

            <span className="truncate font-medium">Col {index + 1}</span>
            <span className="shrink-0 tabular-nums text-slate-400">{Math.round(ratio)}%</span>

            <button
              type="button"
              aria-label={`Column ${String(index + 1)} options`}
              aria-haspopup="menu"
              aria-expanded={menuOpen}
              data-column-menu-trigger={index}
              onClick={(event) => {
                event.stopPropagation();
                setOpenMenuIndex((current) => (current === index ? null : index));
              }}
              className="ml-auto flex h-5 w-5 shrink-0 items-center justify-center rounded text-slate-500 hover:bg-slate-100 hover:text-slate-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-sky-500"
            >
              <MoreHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
            </button>

            {menuOpen ? (
              <ColumnMenu
                index={index}
                count={count}
                itemCount={columnItemCount}
                onMoveLeft={() => {
                  onMove(index, index - 1);
                }}
                onMoveRight={() => {
                  onMove(index, index + 1);
                }}
                onRemove={() => {
                  onRemove(index);
                  setOpenMenuIndex(null);
                }}
                onClose={() => {
                  setOpenMenuIndex(null);
                }}
              />
            ) : null}

            {isDropTarget ? (
              <span
                aria-hidden="true"
                className={cn(
                  'pointer-events-none absolute inset-y-0 w-0.5 bg-sky-500',
                  draggingIndex > index ? 'left-0' : 'right-0'
                )}
              />
            ) : null}
          </div>
        );
      })}

      {draggingIndex !== null && dragGhostX !== null ? (
        <div
          aria-hidden="true"
          style={{ left: dragGhostX }}
          className="pointer-events-none absolute top-full z-50 mt-1 -translate-x-1/2 rounded-md border border-sky-500 bg-sky-600 px-2 py-1 text-[11px] font-semibold whitespace-nowrap text-white shadow-lg tabular-nums"
        >
          Col {draggingIndex + 1} · {Math.round(ghostRatio ?? 0)}%
        </div>
      ) : null}
    </div>
  );
}

type ColumnCardFramesProps = {
  count: number;
  ratios: number[];
  gap: number;
  /** True when the matching header cells sit directly above, so the two merge. */
  merged: boolean;
};

/**
 * Editor-only affordance for an empty row band: one dashed card per grid track.
 * It is purely visual and `pointer-events-none`, so Puck's band dropzone
 * underneath keeps owning the drop, click, and drag targets.
 */
function ColumnCardFrames({ count, ratios, gap, merged }: ColumnCardFramesProps) {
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
          className={cn(
            'border-dashed border-slate-300/90 bg-white/90',
            merged ? 'rounded-b-md border-x border-b border-t-0' : 'rounded-md border'
          )}
        />
      ))}
    </div>
  );
}

/** Editor output: row bands, the column header strip, and the block toolbar. */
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
  const template = buildGridTemplateColumns(ratios);
  const gridStyle = buildColumnsGridStyle(count, ratios, resolvedGap, alignItems);

  const rootRef = useRef<HTMLDivElement>(null);
  const { isToolbarOpen, selectBlock, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const actions = useColumnsActions(id);

  const [announcement, setAnnouncement] = useState('');

  const liveProps = usePuckState((state) => state.getItemById(id)?.props as unknown);
  const rowLengths = getRowLengths(readRowSlots(getRecord(liveProps)));

  const resolvedTracks = useResolvedTrackCount(rootRef, count);
  const tracksAlign = resolvedTracks === null || resolvedTracks === count;
  const showHeader = count > 1 && tracksAlign;

  const runAction = (message: string, action: () => void) => {
    action();
    setAnnouncement(message);
  };

  return (
    <>
      <BlockLayout layout={layout}>
        <div ref={rootRef} style={{ containerType: 'inline-size' }}>
          {showHeader ? (
            <ColumnHeaderRow
              count={count}
              ratios={ratios}
              template={template}
              gap={resolvedGap}
              rowLengths={rowLengths}
              onSelect={selectBlock}
              onMove={(from, to) => {
                runAction(`Column moved to position ${String(to + 1)}.`, () => {
                  actions.moveColumnTo(from, to);
                });
              }}
              onRemove={(index) => {
                runAction(`Column removed. ${String(count - 1)} columns.`, () => {
                  actions.removeColumnAt(index);
                });
              }}
            />
          ) : null}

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
                    <ColumnCardFrames
                      count={count}
                      ratios={ratios}
                      gap={resolvedGap}
                      merged={showHeader && index === 0}
                    />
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
