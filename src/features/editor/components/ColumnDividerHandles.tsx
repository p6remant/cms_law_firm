import { type PointerEvent as ReactPointerEvent, useLayoutEffect, useRef, useState } from 'react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';

const usePuckSelector = createUsePuck();
import {
  MIN_COLUMN_PERCENT,
  buildGridTemplateColumns,
  clampColumnCount,
  countGridTracks,
  formatDividerCenterLeft,
  normalizeColumnRatios,
} from '@/features/editor/utils/columns-utils';
import { cn } from '@/lib/utils';

type DividerDragSession = {
  dividerIndex: number;
  pointerId: number;
  startX: number;
  trackWidth: number;
  startRatios: number[];
  latestRatios: number[];
  totalRatio: number;
  hasChanged: boolean;
};

function getRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

type ColumnDividerHandlesProps = {
  componentId: string;
  componentType: string;
};

/**
 * Renders draggable column-to-column divider handles inside Puck's componentOverlay layer
 * so col-resize cursor and pointer events override Puck's block drag behavior.
 */
export function ColumnDividerHandles({ componentId, componentType }: ColumnDividerHandlesProps) {
  const getPuck = useGetPuck();
  const item = usePuckSelector((state) => state.getItemById(componentId));
  const containerRef = useRef<HTMLDivElement>(null);
  const dragSessionRef = useRef<DividerDragSession | null>(null);
  const gridRefs = useRef<HTMLElement[]>([]);
  const savedVarsRef = useRef<Record<string, string>[] | null>(null);
  const [activeDividerIndex, setActiveDividerIndex] = useState<number | null>(null);
  const [gridTrackCount, setGridTrackCount] = useState<number | null>(null);
  const [previewRatios, setPreviewRatios] = useState<number[] | null>(null);

  const props = getRecord(item?.props);
  const columns = clampColumnCount(props.columnCount);

  // Below the step-down widths the grid wraps into multiple rows, so
  // ratio-derived divider positions no longer line up with the tracks.
  useLayoutEffect(() => {
    if (componentType !== 'Columns' || columns <= 1) return;

    const doc = containerRef.current?.ownerDocument;
    const grid = doc?.querySelector<HTMLElement>(
      `[data-puck-component="${CSS.escape(componentId)}"] .puck-columns-grid`
    );
    if (!grid) return;

    const measure = () => {
      const view = grid.ownerDocument.defaultView;
      if (!view) return;
      setGridTrackCount(countGridTracks(view.getComputedStyle(grid).gridTemplateColumns));
    };

    measure();

    if (typeof ResizeObserver === 'undefined') return;

    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    return () => {
      observer.disconnect();
    };
  }, [columns, componentId, componentType]);

  if (componentType !== 'Columns') {
    return null;
  }

  if (columns <= 1) {
    return null;
  }

  if (gridTrackCount !== null && gridTrackCount !== columns) {
    return null;
  }

  const gap = typeof props.gap === 'number' && Number.isFinite(props.gap) ? props.gap : 16;
  const ratios = previewRatios ?? normalizeColumnRatios(props.columnRatios, columns);
  const totalRatio = ratios.reduce((sum, value) => sum + value, 0) || 100;

  const GRID_TEMPLATE_VARS = [
    '--puck-columns-template',
    '--puck-columns-step-lg',
    '--puck-columns-step-md',
  ] as const;

  /**
   * Captures every row band and its authored template vars so a drag can
   * preview tracks directly in the DOM without rewriting Puck data per frame.
   */
  const captureGrids = () => {
    const doc = containerRef.current?.ownerDocument;
    const grids = Array.from(
      doc?.querySelectorAll<HTMLElement>(
        `[data-puck-component="${CSS.escape(componentId)}"] .puck-columns-grid`
      ) ?? []
    );
    gridRefs.current = grids;

    savedVarsRef.current = grids.map((grid) => {
      const saved: Record<string, string> = {};
      for (const property of GRID_TEMPLATE_VARS) {
        saved[property] = grid.style.getPropertyValue(property);
      }
      return saved;
    });
  };

  const previewGrid = (nextRatios: number[]) => {
    const template = buildGridTemplateColumns(nextRatios);
    for (const grid of gridRefs.current) {
      for (const property of GRID_TEMPLATE_VARS) {
        grid.style.setProperty(property, template);
      }
    }
  };

  const restoreGrid = () => {
    const saved = savedVarsRef.current;
    if (saved) {
      gridRefs.current.forEach((grid, index) => {
        const gridVars = saved[index] ?? {};
        for (const property of GRID_TEMPLATE_VARS) {
          const value = gridVars[property] ?? '';
          if (value) {
            grid.style.setProperty(property, value);
          } else {
            grid.style.removeProperty(property);
          }
        }
      });
    }
    gridRefs.current = [];
    savedVarsRef.current = null;
  };

  const commitRatios = (nextRatios: number[], recordHistory: boolean) => {
    const livePuck = getPuck();
    const liveSelector = livePuck.getSelectorForId(componentId);
    const liveItem = liveSelector ? livePuck.getItemById(componentId) : undefined;
    if (!liveSelector || !liveItem) return;
    const liveItemProps = getRecord(liveItem.props);
    const liveItemId = liveItemProps.id;
    if (typeof liveItemId !== 'string') return;

    livePuck.dispatch({
      type: 'replace',
      destinationIndex: liveSelector.index,
      destinationZone: liveSelector.zone,
      data: {
        ...liveItem,
        props: {
          ...liveItemProps,
          id: liveItemId,
          columnRatios: nextRatios,
        },
      },
      recordHistory,
    });
  };

  const handlePointerDown = (dividerIndex: number, e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.button !== 0) return;

    e.preventDefault();
    e.stopPropagation();

    const containerEl = containerRef.current;
    if (!containerEl) return;

    const totalGapPx = (columns - 1) * gap;
    const trackWidth = containerEl.getBoundingClientRect().width - totalGapPx;
    if (trackWidth <= 0) return;

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without active capture.
    }

    dragSessionRef.current = {
      dividerIndex,
      pointerId: e.pointerId,
      startX: e.clientX,
      trackWidth,
      startRatios: [...ratios],
      latestRatios: [...ratios],
      totalRatio,
      hasChanged: false,
    };
    captureGrids();
    setPreviewRatios([...ratios]);
    setActiveDividerIndex(dividerIndex);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) return;

    e.stopPropagation();

    const deltaX = e.clientX - session.startX;
    const deltaRatio = (deltaX / session.trackWidth) * session.totalRatio;
    const leftIndex = session.dividerIndex;
    const rightIndex = leftIndex + 1;
    const startLeft = session.startRatios[leftIndex] ?? 0;
    const startRight = session.startRatios[rightIndex] ?? 0;
    const pairTotal = startLeft + startRight;
    const minRatio = Math.min(MIN_COLUMN_PERCENT, pairTotal / 2);

    const clampedLeft = Math.min(Math.max(startLeft + deltaRatio, minRatio), pairTotal - minRatio);
    const roundedLeft = Math.round(clampedLeft * 10) / 10;
    const roundedRight = Math.round((pairTotal - roundedLeft) * 10) / 10;

    if (
      roundedLeft === session.latestRatios[leftIndex] &&
      roundedRight === session.latestRatios[rightIndex]
    ) {
      return;
    }

    const nextRatios = [...session.startRatios];
    nextRatios[leftIndex] = roundedLeft;
    nextRatios[rightIndex] = roundedRight;
    session.latestRatios = nextRatios;
    session.hasChanged = true;

    setPreviewRatios(nextRatios);
    previewGrid(nextRatios);
  };

  const finishDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) return;

    e.stopPropagation();
    dragSessionRef.current = null;
    setActiveDividerIndex(null);
    setPreviewRatios(null);
    restoreGrid();

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic pointer events without active capture.
    }

    if (session.hasChanged) {
      commitRatios(session.latestRatios, true);
    }
  };

  return (
    <div ref={containerRef} className="pointer-events-none absolute inset-0">
      {Array.from({ length: columns - 1 }, (_, dividerIndex) => {
        const cumulativeRatio = ratios
          .slice(0, dividerIndex + 1)
          .reduce((sum, value) => sum + value, 0);
        const cumulativeFraction = cumulativeRatio / totalRatio;
        const isActive = activeDividerIndex === dividerIndex;
        const leftPct = Math.round(ratios[dividerIndex] ?? 0);
        const rightPct = Math.round(ratios[dividerIndex + 1] ?? 0);

        return (
          <button
            key={`col-divider-${String(dividerIndex)}`}
            type="button"
            aria-label={`Resize column ${String(dividerIndex + 1)} and column ${String(dividerIndex + 2)}`}
            onPointerDown={(e) => {
              handlePointerDown(dividerIndex, e);
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={finishDrag}
            onPointerCancel={finishDrag}
            onClick={(e) => {
              e.stopPropagation();
            }}
            style={{
              left: formatDividerCenterLeft(cumulativeFraction, dividerIndex, columns, gap),
            }}
            className="group pointer-events-auto absolute inset-y-0 z-30 flex w-4 -translate-x-1/2 cursor-col-resize touch-none items-center justify-center bg-transparent select-none focus-visible:outline-none"
          >
            <span
              aria-hidden="true"
              className={cn(
                'pointer-events-none absolute inset-y-1 w-0.5 transition-colors',
                isActive ? 'bg-sky-500' : 'bg-transparent group-hover:bg-sky-400'
              )}
            />
            <span
              aria-hidden="true"
              className={cn(
                'relative flex h-7 w-1.5 items-center justify-center rounded-full border shadow-xs transition-colors',
                isActive
                  ? 'border-sky-600 bg-sky-50'
                  : 'border-slate-300 bg-white group-hover:border-sky-500 group-hover:bg-sky-50'
              )}
            >
              <span className="h-3 w-px bg-slate-400 group-hover:bg-sky-600" />
            </span>
            {isActive ? (
              <span className="pointer-events-none absolute -top-6 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-neutral-900/90 px-1.5 py-0.5 font-mono text-[10px] font-semibold text-white shadow tabular-nums">
                {leftPct}% / {rightPct}%
              </span>
            ) : null}
          </button>
        );
      })}
    </div>
  );
}
