import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { type ComponentData, useGetPuck, usePuck } from '@puckeditor/core';
import {
  DEFAULT_BLOCK_MIN_HEIGHT_PX,
  MIN_BLOCK_HEIGHT_PX,
  buildComponentDataWithDimensions,
  calculateResizedHeightPx,
  calculateResizedWidthPercent,
  clampMinHeightPx,
  clampWidthPercent,
  getComponentMinHeightPx,
  getComponentWidthPercent,
  isLayoutResizableComponent,
} from '@/features/editor/utils/layout-utils';
import { cn } from '@/lib/utils';

type BlockResizeOverlayProps = {
  children: ReactNode;
  hover: boolean;
  isSelected: boolean;
  componentId: string;
  componentType: string;
};

type ResizeHandleKind = 'left' | 'right' | 'top' | 'bottom' | 'corner';

type ResizeDragSession = {
  kind: ResizeHandleKind;
  pointerId: number;
  startX: number;
  startY: number;
  startWidthPercent: number;
  startHeightPx: number;
  containerWidth: number;
  latestWidthPercent: number;
  latestHeightPx: number;
  hasChanged: boolean;
  initialItem: ComponentData;
};

function measureResizeContainerWidth(
  buttonEl: HTMLButtonElement,
  componentId: string,
  startWidthPercent: number
): number {
  const ownerDoc = buttonEl.ownerDocument;
  const view = ownerDoc.defaultView;
  const escapedId = CSS.escape(componentId);
  const blockEl = ownerDoc.querySelector<HTMLElement>(`[data-puck-component="${escapedId}"]`);
  const parentEl = blockEl?.parentElement;

  if (blockEl && parentEl && view) {
    const parentStyle = view.getComputedStyle(parentEl);
    if (parentStyle.display === 'grid' || parentStyle.display === 'inline-grid') {
      const blockRectWidth = blockEl.getBoundingClientRect().width;
      if (blockRectWidth > 0) {
        return (blockRectWidth * 100) / startWidthPercent;
      }
    }

    const paddingLeft = Number.parseFloat(parentStyle.paddingLeft) || 0;
    const paddingRight = Number.parseFloat(parentStyle.paddingRight) || 0;
    const contentWidth = parentEl.getBoundingClientRect().width - paddingLeft - paddingRight;
    if (contentWidth > 0) {
      return contentWidth;
    }
  }

  if (blockEl) {
    const blockRectWidth = blockEl.getBoundingClientRect().width;
    if (blockRectWidth > 0) {
      return (blockRectWidth * 100) / startWidthPercent;
    }
  }

  const overlayEl = buttonEl.closest<HTMLElement>('[data-puck-overlay]');
  if (overlayEl) {
    const overlayRectWidth = overlayEl.getBoundingClientRect().width;
    if (overlayRectWidth > 0) {
      return (overlayRectWidth * 100) / startWidthPercent;
    }
  }

  return 0;
}

function measureBlockCurrentHeight(buttonEl: HTMLButtonElement, componentId: string): number {
  const ownerDoc = buttonEl.ownerDocument;
  const escapedId = CSS.escape(componentId);
  const blockEl = ownerDoc.querySelector<HTMLElement>(`[data-puck-component="${escapedId}"]`);
  if (blockEl) {
    const h = blockEl.getBoundingClientRect().height;
    if (h > 0) return h;
  }

  const overlayEl = buttonEl.closest<HTMLElement>('[data-puck-overlay]');
  if (overlayEl) {
    const h = overlayEl.getBoundingClientRect().height;
    if (h > 0) return h;
  }

  return 0;
}

/**
 * Renders five resize handles over layout-enabled blocks in the /editor canvas:
 *   – Left edge   → ew-resize cursor, scales width + proportional height
 *   – Right edge  → ew-resize cursor, scales width + proportional height
 *   – Top edge    → ns-resize cursor, scales height + proportional width
 *   – Bottom edge → ns-resize cursor, scales height + proportional width
 *   – Bottom-right corner → nwse-resize, independent width + height
 * Commits with recordHistory: true on release for clean undo/redo.
 */
export function BlockResizeOverlay({
  children,
  hover,
  isSelected,
  componentId,
  componentType,
}: BlockResizeOverlayProps) {
  const { appState, config, dispatch, getItemById, getPermissions, getSelectorForId } = usePuck();
  const getPuck = useGetPuck();

  const [activeDrag, setActiveDrag] = useState<{
    widthPercent: number;
    heightPx: number;
    kind: ResizeHandleKind;
  } | null>(null);

  const dragSessionRef = useRef<ResizeDragSession | null>(null);

  useEffect(() => {
    return () => {
      dragSessionRef.current = null;
    };
  }, []);

  const selector = getSelectorForId(componentId);
  const currentItem = selector ? getItemById(componentId) : undefined;
  const componentConfig = config.components[componentType];
  const hasLayout = isLayoutResizableComponent(componentConfig?.fields, currentItem);
  const permissions = currentItem ? getPermissions({ item: currentItem }) : undefined;
  const canResize = Boolean(
    selector &&
    currentItem &&
    hasLayout &&
    permissions?.edit !== false &&
    !currentItem.readOnly?.layout
  );

  if (!canResize) {
    return <>{children}</>;
  }

  const isDragging = activeDrag !== null;
  const showResizeHandle = !appState.ui.isDragging && (isSelected || hover || isDragging);

  // Avoid unnecessary optional chains: derive kind from activeDrag safely.
  const activeKind: ResizeHandleKind | null = activeDrag !== null ? activeDrag.kind : null;
  const displayedWidthPercent =
    activeDrag !== null ? activeDrag.widthPercent : getComponentWidthPercent(currentItem);
  const displayedHeightPx =
    activeDrag !== null ? activeDrag.heightPx : getComponentMinHeightPx(currentItem);

  const showWidthBadge = activeKind !== null && activeKind !== 'top' && activeKind !== 'bottom';
  const showHeightBadge = activeKind !== null && activeKind !== 'left' && activeKind !== 'right';

  // ─── Shared drag logic ────────────────────────────────────────────────────

  const startDrag = (e: ReactPointerEvent<HTMLButtonElement>, kind: ResizeHandleKind) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;

    e.preventDefault();
    e.stopPropagation();

    const puck = getPuck();
    const liveSelector = puck.getSelectorForId(componentId);
    const liveItem = liveSelector ? puck.getItemById(componentId) : undefined;
    if (!liveSelector || !liveItem) return;

    const startWidthPercent = getComponentWidthPercent(liveItem);
    const storedHeightPx = getComponentMinHeightPx(liveItem);

    // For vertical handles, use DOM height when no stored height yet
    const startHeightPx =
      storedHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX
        ? storedHeightPx
        : Math.max(
            MIN_BLOCK_HEIGHT_PX,
            Math.round(measureBlockCurrentHeight(e.currentTarget, componentId))
          );

    // Container width is only needed for horizontal / corner handles
    let containerWidth = 0;
    if (kind !== 'top' && kind !== 'bottom') {
      containerWidth = measureResizeContainerWidth(e.currentTarget, componentId, startWidthPercent);
      if (!Number.isFinite(containerWidth) || containerWidth <= 0) return;
    }

    if (!isSelected) {
      dispatch({
        type: 'setUi',
        ui: { itemSelector: liveSelector },
        recordHistory: false,
      });
    }

    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      // Ignore synthetic pointer events without an active OS pointer capture.
    }

    dragSessionRef.current = {
      kind,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startWidthPercent,
      startHeightPx,
      containerWidth,
      latestWidthPercent: startWidthPercent,
      latestHeightPx: startHeightPx,
      hasChanged: false,
      initialItem: liveItem,
    };

    setActiveDrag({ widthPercent: startWidthPercent, heightPx: startHeightPx, kind });
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) return;

    e.preventDefault();
    e.stopPropagation();

    const deltaX = e.clientX - session.startX;
    const deltaY = e.clientY - session.startY;

    let nextWidthPercent = session.latestWidthPercent;
    let nextHeightPx = session.latestHeightPx;

    if (session.kind === 'left' || session.kind === 'right') {
      // Primary: width from X drag. Proportional: height scales with width ratio.
      nextWidthPercent = calculateResizedWidthPercent({
        startWidthPercent: session.startWidthPercent,
        deltaX,
        containerWidth: session.containerWidth,
        edge: session.kind === 'left' ? 'left' : 'right',
      });
      if (session.startWidthPercent > 0 && session.startHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX) {
        const ratio = nextWidthPercent / session.startWidthPercent;
        nextHeightPx = clampMinHeightPx(Math.round(session.startHeightPx * ratio));
      }
    } else if (session.kind === 'top' || session.kind === 'bottom') {
      // Primary: height from Y drag. Proportional: width scales with height ratio.
      const signedDeltaY = session.kind === 'top' ? -deltaY : deltaY;
      nextHeightPx = calculateResizedHeightPx({
        startHeightPx: session.startHeightPx,
        deltaY: signedDeltaY,
      });
      if (
        session.startHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX &&
        nextHeightPx > DEFAULT_BLOCK_MIN_HEIGHT_PX
      ) {
        const ratio = nextHeightPx / session.startHeightPx;
        nextWidthPercent = clampWidthPercent(Math.round(session.startWidthPercent * ratio));
      }
    } else {
      // Corner: independent axes.
      nextWidthPercent = calculateResizedWidthPercent({
        startWidthPercent: session.startWidthPercent,
        deltaX,
        containerWidth: session.containerWidth,
        edge: 'right',
      });
      nextHeightPx = calculateResizedHeightPx({
        startHeightPx: session.startHeightPx,
        deltaY,
      });
    }

    setActiveDrag({ widthPercent: nextWidthPercent, heightPx: nextHeightPx, kind: session.kind });

    if (
      nextWidthPercent === session.latestWidthPercent &&
      nextHeightPx === session.latestHeightPx
    ) {
      return;
    }

    session.latestWidthPercent = nextWidthPercent;
    session.latestHeightPx = nextHeightPx;
    session.hasChanged = true;

    const livePuck = getPuck();
    const liveSelector = livePuck.getSelectorForId(componentId);
    const liveItem = liveSelector ? livePuck.getItemById(componentId) : undefined;
    if (!liveSelector || !liveItem) return;

    dispatch({
      type: 'replace',
      destinationIndex: liveSelector.index,
      destinationZone: liveSelector.zone,
      data: buildComponentDataWithDimensions(liveItem, nextWidthPercent, nextHeightPx),
      recordHistory: false,
    });
  };

  const finishResize = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) return;

    e.stopPropagation();
    dragSessionRef.current = null;
    setActiveDrag(null);

    try {
      if (e.currentTarget.hasPointerCapture(e.pointerId)) {
        e.currentTarget.releasePointerCapture(e.pointerId);
      }
    } catch {
      // Ignore synthetic pointer events without an active pointer capture.
    }

    const livePuck = getPuck();
    const liveSelector = livePuck.getSelectorForId(componentId);
    const liveItem = liveSelector ? livePuck.getItemById(componentId) : undefined;
    if (!liveSelector || !liveItem) return;

    const widthChanged = session.latestWidthPercent !== session.startWidthPercent;
    const heightChanged = session.latestHeightPx !== session.startHeightPx;

    if (widthChanged || heightChanged) {
      dispatch({
        type: 'replace',
        destinationIndex: liveSelector.index,
        destinationZone: liveSelector.zone,
        data: buildComponentDataWithDimensions(
          liveItem,
          session.latestWidthPercent,
          session.latestHeightPx
        ),
        recordHistory: true,
      });
    } else if (session.hasChanged) {
      dispatch({
        type: 'replace',
        destinationIndex: liveSelector.index,
        destinationZone: liveSelector.zone,
        data: session.initialItem,
        recordHistory: false,
      });
    }
  };

  const stopClick = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  // ─── Shared button class helpers ─────────────────────────────────────────

  const edgeButtonBase =
    'pointer-events-auto touch-none select-none transition-opacity focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600';

  const horizontalHandleClass = cn(
    edgeButtonBase,
    'absolute top-1/2 -translate-y-1/2 flex h-12 w-3 cursor-ew-resize items-center justify-center rounded-sm border border-neutral-300/80 bg-white/95 text-neutral-400 hover:bg-white hover:text-neutral-700'
  );

  const verticalHandleClass = cn(
    edgeButtonBase,
    'absolute left-1/2 -translate-x-1/2 flex h-3 w-12 cursor-ns-resize items-center justify-center rounded-sm border border-neutral-300/80 bg-white/95 text-neutral-400 hover:bg-white hover:text-neutral-700'
  );

  // ─── Icons ───────────────────────────────────────────────────────────────

  const HorizIcon = (
    <svg
      width="6"
      height="12"
      viewBox="0 0 6 12"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none shrink-0"
    >
      <path
        d="M2 3 L0.5 6 L2 9"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M4 3 L5.5 6 L4 9"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const VertIcon = (
    <svg
      width="12"
      height="6"
      viewBox="0 0 12 6"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none shrink-0"
    >
      <path
        d="M3 2 L6 0.5 L9 2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M3 4 L6 5.5 L9 4"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );

  const CornerIcon = (
    <svg
      width="10"
      height="10"
      viewBox="0 0 10 10"
      fill="none"
      aria-hidden="true"
      className="pointer-events-none block"
    >
      <line
        x1="2"
        y1="9"
        x2="9"
        y2="2"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <line
        x1="5.5"
        y1="9"
        x2="9"
        y2="5.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <line
        x1="9"
        y1="9"
        x2="9"
        y2="9"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );

  // ─── Render ───────────────────────────────────────────────────────────────

  return (
    <>
      {children}
      {showResizeHandle && (
        <div className="pointer-events-none absolute inset-0">
          {/* Width badge */}
          {showWidthBadge && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute top-1 left-1/2 -translate-x-1/2 rounded bg-neutral-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums"
            >
              {displayedWidthPercent}%
            </div>
          )}

          {/* Height badge */}
          {showHeightBadge && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute top-1/2 left-1 -translate-y-1/2 rounded bg-neutral-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums"
            >
              {displayedHeightPx}px
            </div>
          )}

          {/* Left edge — horizontal / proportional */}
          <button
            type="button"
            aria-label="Resize block from left"
            title={`Resize from left (${String(displayedWidthPercent)}%)`}
            className={cn(horizontalHandleClass, 'left-0')}
            onPointerDown={(e) => {
              startDrag(e, 'left');
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onClick={stopClick}
          >
            {HorizIcon}
          </button>

          {/* Right edge — horizontal / proportional */}
          <button
            type="button"
            aria-label="Resize block from right"
            title={`Resize from right (${String(displayedWidthPercent)}%)`}
            className={cn(horizontalHandleClass, 'right-0')}
            onPointerDown={(e) => {
              startDrag(e, 'right');
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onClick={stopClick}
          >
            {HorizIcon}
          </button>

          {/* Top edge — vertical / proportional */}
          <button
            type="button"
            aria-label="Resize block from top"
            title={`Resize from top (${String(displayedHeightPx)}px)`}
            className={cn(verticalHandleClass, 'top-0')}
            onPointerDown={(e) => {
              startDrag(e, 'top');
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onClick={stopClick}
          >
            {VertIcon}
          </button>

          {/* Bottom edge — vertical / proportional */}
          <button
            type="button"
            aria-label="Resize block from bottom"
            title={`Resize from bottom (${String(displayedHeightPx)}px)`}
            className={cn(verticalHandleClass, 'bottom-0')}
            onPointerDown={(e) => {
              startDrag(e, 'bottom');
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onClick={stopClick}
          >
            {VertIcon}
          </button>

          {/* Bottom-right corner — independent width + height */}
          <button
            type="button"
            aria-label="Resize block width and height"
            title={`Resize (${String(displayedWidthPercent)}% × ${String(displayedHeightPx)}px)`}
            className={cn(
              edgeButtonBase,
              'absolute right-0 bottom-0 flex h-5 w-5 cursor-nwse-resize items-end justify-end rounded-tl-sm border-t border-l border-neutral-300/80 bg-white/95 p-0.5 text-neutral-600 hover:bg-white hover:text-neutral-900'
            )}
            onPointerDown={(e) => {
              startDrag(e, 'corner');
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onClick={stopClick}
          >
            {CornerIcon}
          </button>
        </div>
      )}
    </>
  );
}
