import { type PointerEvent as ReactPointerEvent, useRef, useState } from 'react';
import { useGetPuck, usePuck } from '@puckeditor/core';
import {
  formatDividerCenterLeft,
  GRID_PRESET_DEFAULTS,
  normalizeColumnRatios,
} from '@/features/editor/utils/grid-preset-utils';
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

const MIN_COLUMN_PERCENT = 10;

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
  const preset = GRID_PRESET_DEFAULTS[componentType];
  const getPuck = useGetPuck();
  const { getItemById } = usePuck();
  const item = getItemById(componentId);
  const containerRef = useRef<HTMLDivElement>(null);
  const dragSessionRef = useRef<DividerDragSession | null>(null);
  const [activeDividerIndex, setActiveDividerIndex] = useState<number | null>(null);

  if (!preset || preset.columns <= 1) {
    return null;
  }

  const columns = preset.columns;
  const props = getRecord(item?.props);
  const gap = typeof props.gap === 'number' && Number.isFinite(props.gap) ? props.gap : 16;
  const ratios = normalizeColumnRatios(props.columnRatios, columns, preset.defaultRatios);
  const totalRatio = ratios.reduce((sum, value) => sum + value, 0) || 100;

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

    commitRatios(nextRatios, false);
  };

  const finishDrag = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) return;

    e.stopPropagation();
    dragSessionRef.current = null;
    setActiveDividerIndex(null);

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
