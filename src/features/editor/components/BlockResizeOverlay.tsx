import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';

const usePuckSelector = createUsePuck();
import { ColumnDividerHandles } from '@/features/editor/components/ColumnDividerHandles';
import { type TextAlign } from '@/features/editor/types';
import {
  DEFAULT_BLOCK_MIN_HEIGHT_PX,
  MIN_BLOCK_HEIGHT_PX,
  buildComponentDataWithDimensions,
  calculateResizedHeightPx,
  clampMarginPercent,
  clampWidthPercent,
  getComponentAlign,
  getComponentMarginLeftPercent,
  getComponentMinHeightPx,
  getComponentWidthPercent,
  isFitContentLayout,
  isGrowLayout,
  isLayoutResizableComponent,
} from '@/features/editor/utils/layout-utils';
import {
  calculateLockedAspectResize,
  isMediaAspectRatioBlockType,
  isVerticallyLockedBlock,
  resolveBlockAspectRatio,
} from '@/features/editor/utils/resize-aspect-utils';
import {
  type SavedBlockPreviewStyles,
  applyBlockPreviewStyles,
  captureBlockPreviewStyles,
  restoreBlockPreviewStyles,
} from '@/features/editor/utils/resize-preview-utils';
import { cn } from '@/lib/utils';

type BlockResizeOverlayProps = {
  children: ReactNode;
  hover: boolean;
  isSelected: boolean;
  componentId: string;
  componentType: string;
};

type ResizeHandleKind = 'right' | 'left' | 'bottom' | 'corner' | 'corner-left';

type ResizeDragSession = {
  kind: ResizeHandleKind;
  pointerId: number;
  startX: number;
  startY: number;
  startWidthPercent: number;
  startHeightPx: number;
  startLeftPercent: number;
  startRightPercent: number;
  align: TextAlign;
  containerWidth: number;
  /** Locked width/height ratio, or null when the height resizes independently. */
  ratio: number | null;
  /** True when the block has no vertical resize (ratio-locked media or a rule). */
  heightLocked: boolean;
  latestWidthPercent: number;
  latestHeightPx: number;
  latestLeftPercent: number;
  hasChanged: boolean;
  targetEl: HTMLElement | null;
  savedStyles: SavedBlockPreviewStyles | null;
};

function findBlockElement(buttonEl: HTMLElement, componentId: string): HTMLElement | null {
  return buttonEl.ownerDocument.querySelector<HTMLElement>(
    `[data-puck-component="${CSS.escape(componentId)}"]`
  );
}

function measureResizeContainerWidth(
  buttonEl: HTMLElement,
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

function measureBlockCurrentHeight(buttonEl: HTMLElement, componentId: string): number {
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

function measureBlockCurrentLeftPercent(
  buttonEl: HTMLElement,
  componentId: string,
  containerWidth: number
): number {
  const ownerDoc = buttonEl.ownerDocument;
  const escapedId = CSS.escape(componentId);
  const blockEl = ownerDoc.querySelector<HTMLElement>(`[data-puck-component="${escapedId}"]`);
  const parentEl = blockEl?.parentElement;

  if (blockEl && parentEl && containerWidth > 0) {
    const blockRect = blockEl.getBoundingClientRect();
    const parentRect = parentEl.getBoundingClientRect();
    const parentStyle = ownerDoc.defaultView?.getComputedStyle(parentEl);
    const parentPaddingLeft = Number.parseFloat(parentStyle?.paddingLeft || '0') || 0;
    const currentLeftPx = blockRect.left - (parentRect.left + parentPaddingLeft);
    if (currentLeftPx > 0) {
      return clampMarginPercent(Math.round((currentLeftPx / containerWidth) * 100));
    }
  }

  return 0;
}

/**
 * Measures how much of its container a block currently occupies. Used for cells
 * whose stored layout derives the width from flex (`grow`) or content (`fit`),
 * so the first resize drag starts from what is actually on screen instead of
 * jumping to a stored 100%.
 */
function measureBlockCurrentWidthPercent(
  buttonEl: HTMLElement,
  componentId: string,
  containerWidth: number
): number | null {
  if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
    return null;
  }

  const ownerDoc = buttonEl.ownerDocument;
  const escapedId = CSS.escape(componentId);
  const blockEl = ownerDoc.querySelector<HTMLElement>(`[data-puck-component="${escapedId}"]`);
  if (!blockEl) {
    return null;
  }

  const width = blockEl.getBoundingClientRect().width;
  if (width <= 0) {
    return null;
  }

  return clampWidthPercent((width * 100) / containerWidth);
}

/**
 * Renders full-edge interactive resize borders over layout-enabled blocks in /editor:
 *   1. Displays ONLY when the block is selected (`isSelected === true`).
 *   2. Hovering anywhere along the border displays resize cursor and allows dragging.
 *   3. Dragging the right edge anchors the left edge so it never moves; dragging the left edge
 *      anchors the right edge; dragging the bottom anchors the top; dragging corner anchors top-left.
 */
export function BlockResizeOverlay(props: BlockResizeOverlayProps) {
  const [isResizeDragging, setIsResizeDragging] = useState(false);

  if (!props.isSelected && !isResizeDragging) {
    return <>{props.children}</>;
  }

  return <SelectedBlockResizeOverlay {...props} onResizeDraggingChange={setIsResizeDragging} />;
}

type SelectedBlockResizeOverlayProps = BlockResizeOverlayProps & {
  onResizeDraggingChange: (dragging: boolean) => void;
};

function SelectedBlockResizeOverlay({
  children,
  isSelected,
  componentId,
  componentType,
  onResizeDraggingChange,
}: SelectedBlockResizeOverlayProps) {
  const getPuck = useGetPuck();
  const currentItem = usePuckSelector((state) =>
    state.getSelectorForId(componentId) ? state.getItemById(componentId) : undefined
  );
  const componentFields = usePuckSelector(
    (state) => state.config.components[componentType]?.fields
  );
  const canEdit = usePuckSelector((state) => {
    const item = state.getItemById(componentId);
    return item ? state.getPermissions({ item }).edit : false;
  });
  const isPuckDragging = usePuckSelector((state) => state.appState.ui.isDragging);

  const [activeDrag, setActiveDrag] = useState<{
    widthPercent: number;
    heightPx: number;
    kind: ResizeHandleKind;
  } | null>(null);

  const dragSessionRef = useRef<ResizeDragSession | null>(null);

  useEffect(() => {
    return () => {
      if (dragSessionRef.current?.targetEl && dragSessionRef.current.savedStyles) {
        restoreBlockPreviewStyles(
          dragSessionRef.current.targetEl,
          dragSessionRef.current.savedStyles
        );
      }
      dragSessionRef.current = null;
      onResizeDraggingChange(false);
    };
  }, [onResizeDraggingChange]);

  // Cells resize even while their width comes from flex grow or fit-content:
  // the drag rebuilds the layout without those flags, so there is something to
  // write. Every other block keeps the stricter check.
  const hasLayout = isLayoutResizableComponent(componentFields, currentItem, {
    allowDerivedWidth: componentType === 'ColumnBlock',
  });
  // Media blocks lock their frame to an aspect ratio; the ratio then owns the
  // height, so only the bottom corners remain as resize handles.
  const lockedRatio = resolveBlockAspectRatio(
    componentType,
    currentItem?.props as Record<string, unknown> | undefined
  );
  const isMediaBlock = isMediaAspectRatioBlockType(componentType);
  const canResize = Boolean(currentItem && hasLayout && canEdit && !currentItem.readOnly?.layout);

  // Requirement 1: Only display when the block is selected (or actively dragging)
  const isDragging = activeDrag !== null;
  const showResizeOverlay = canResize && !isPuckDragging && (isSelected || isDragging);

  if (!canResize) {
    return <>{children}</>;
  }

  const activeKind: ResizeHandleKind | null = activeDrag !== null ? activeDrag.kind : null;
  const displayedWidthPercent =
    activeDrag !== null ? activeDrag.widthPercent : getComponentWidthPercent(currentItem);
  // A locked height derives from the width or from content, so there is no
  // stored height to show and no bottom handle to drag.
  const heightLocked =
    lockedRatio !== null ||
    isVerticallyLockedBlock(
      componentType,
      currentItem?.props as Record<string, unknown> | undefined
    );
  const displayedHeightPx =
    activeDrag !== null
      ? activeDrag.heightPx
      : !heightLocked
        ? getComponentMinHeightPx(currentItem)
        : 0;
  const canDragHeight = !heightLocked;
  const showBottomLeftCorner = isMediaBlock;

  // ─── Drag Lifecycle ───────────────────────────────────────────────────────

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
    const storedLeftPercent = getComponentMarginLeftPercent(liveItem);
    const align = getComponentAlign(liveItem);
    const ratio = resolveBlockAspectRatio(componentType, liveItem.props as Record<string, unknown>);

    const derivedWidthLayout = (liveItem.props as { layout?: unknown }).layout;
    const widthComesFromLayout =
      isGrowLayout(derivedWidthLayout) || isFitContentLayout(derivedWidthLayout);

    const containerWidth = measureResizeContainerWidth(
      e.currentTarget,
      componentId,
      startWidthPercent
    );
    if (!Number.isFinite(containerWidth) || containerWidth <= 0) return;

    // A grow/fit cell has no meaningful stored percentage, so seed the drag from
    // its rendered width. Without this the first drag would snap to 100%.
    const measuredWidthPercent = widthComesFromLayout
      ? measureBlockCurrentWidthPercent(e.currentTarget, componentId, containerWidth)
      : null;
    const dragStartWidthPercent = measuredWidthPercent ?? startWidthPercent;

    // Anchor calculation:
    // Determine the exact current left position of the block.
    // If marginLeftPercent was already explicitly set, use it; otherwise measure from the DOM.
    let startLeftPercent = storedLeftPercent;
    if (startLeftPercent === 0 && dragStartWidthPercent < 100) {
      startLeftPercent = measureBlockCurrentLeftPercent(
        e.currentTarget,
        componentId,
        containerWidth
      );
    }
    const startRightPercent = Math.min(100, startLeftPercent + dragStartWidthPercent);

    // Determine starting pixel height for vertical/corner handles. A stored
    // min-height below the content height cannot shrink the block, so the drag
    // starts from whatever is actually on screen; otherwise the first stretch of
    // the drag does nothing.
    let effectiveStartHeight = storedHeightPx;
    if (kind === 'bottom' || kind === 'corner' || kind === 'corner-left') {
      const domHeight = measureBlockCurrentHeight(e.currentTarget, componentId);
      if (domHeight > 0) {
        effectiveStartHeight = Math.max(effectiveStartHeight, Math.round(domHeight));
      } else if (effectiveStartHeight <= DEFAULT_BLOCK_MIN_HEIGHT_PX) {
        effectiveStartHeight = MIN_BLOCK_HEIGHT_PX;
      }
    }

    if (!isSelected) {
      puck.dispatch({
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

    const targetEl = findBlockElement(e.currentTarget, componentId);
    const savedStyles = targetEl ? captureBlockPreviewStyles(targetEl) : null;

    dragSessionRef.current = {
      kind,
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startWidthPercent: dragStartWidthPercent,
      startHeightPx: effectiveStartHeight,
      startLeftPercent,
      startRightPercent,
      align,
      containerWidth,
      ratio,
      heightLocked:
        ratio !== null ||
        isVerticallyLockedBlock(componentType, liveItem.props as Record<string, unknown>),
      latestWidthPercent: dragStartWidthPercent,
      latestHeightPx: effectiveStartHeight,
      latestLeftPercent: startLeftPercent,
      hasChanged: false,
      targetEl,
      savedStyles,
    };

    onResizeDraggingChange(true);
    setActiveDrag({
      widthPercent: dragStartWidthPercent,
      heightPx: effectiveStartHeight,
      kind,
    });
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) return;

    e.preventDefault();
    e.stopPropagation();

    const deltaX = e.clientX - session.startX;
    const deltaY = e.clientY - session.startY;

    let nextWidthPercent: number;
    let nextLeftPercent: number;
    let nextHeightPx = session.startHeightPx;

    // Requirement 3:
    // – Resizing from Right: Anchors Left edge at startLeftPercent. Top and bottom never move!
    // – Resizing from Left: Anchors Right edge at startRightPercent. Top and bottom never move!
    // – Resizing from Bottom: Anchors Top edge. Left and right never move!
    // – Resizing from Corner: Anchors Top-Left. Only right and bottom move!
    //
    // A block with no vertical resize keeps its corners as pure width handles, so
    // dragging the bottom-right corner of a rule never stretches its height.
    const kind: ResizeHandleKind = !session.heightLocked
      ? session.kind
      : session.kind === 'corner'
        ? 'right'
        : session.kind === 'corner-left'
          ? 'left'
          : session.kind;

    if (kind === 'right') {
      const deltaPercent = (deltaX / session.containerWidth) * 100;
      nextWidthPercent = clampWidthPercent(session.startWidthPercent + deltaPercent);
      // Guarantee the block does not exceed container boundary from the pinned left edge
      if (session.startLeftPercent + nextWidthPercent > 100) {
        nextWidthPercent = clampWidthPercent(100 - session.startLeftPercent);
      }
      nextLeftPercent = session.startLeftPercent;
    } else if (kind === 'left') {
      const deltaPercent = (deltaX / session.containerWidth) * 100;
      // Moving left (negative delta) moves left edge left; moving right (positive delta) moves left edge right
      nextLeftPercent = Math.max(
        0,
        Math.min(session.startRightPercent - 10, session.startLeftPercent + deltaPercent)
      );
      nextWidthPercent = clampWidthPercent(session.startRightPercent - nextLeftPercent);
    } else if (kind === 'bottom') {
      nextHeightPx = calculateResizedHeightPx({
        startHeightPx: session.startHeightPx,
        deltaY,
      });
      nextWidthPercent = session.startWidthPercent;
      nextLeftPercent = session.startLeftPercent;
    } else {
      if (session.ratio !== null) {
        // Ratio-locked: width drives the height through CSS aspect-ratio, so
        // only width (and the anchored left edge) is persisted.
        const locked = calculateLockedAspectResize({
          edge: kind === 'corner' ? 'right' : 'left',
          startWidthPercent: session.startWidthPercent,
          startLeftPercent: session.startLeftPercent,
          startRightPercent: session.startRightPercent,
          deltaX,
          deltaY,
          containerWidth: session.containerWidth,
          ratio: session.ratio,
        });
        nextWidthPercent = locked.widthPercent;
        nextLeftPercent = locked.leftPercent;
        nextHeightPx = 0;
      } else if (kind === 'corner-left') {
        const deltaPercent = (deltaX / session.containerWidth) * 100;
        nextLeftPercent = Math.max(
          0,
          Math.min(session.startRightPercent - 10, session.startLeftPercent + deltaPercent)
        );
        nextWidthPercent = clampWidthPercent(session.startRightPercent - nextLeftPercent);
        nextHeightPx = calculateResizedHeightPx({
          startHeightPx: session.startHeightPx,
          deltaY,
        });
      } else {
        const deltaPercent = (deltaX / session.containerWidth) * 100;
        nextWidthPercent = clampWidthPercent(session.startWidthPercent + deltaPercent);
        if (session.startLeftPercent + nextWidthPercent > 100) {
          nextWidthPercent = clampWidthPercent(100 - session.startLeftPercent);
        }
        nextLeftPercent = session.startLeftPercent;
        nextHeightPx = calculateResizedHeightPx({
          startHeightPx: session.startHeightPx,
          deltaY,
        });
      }
    }

    if (
      nextWidthPercent === session.latestWidthPercent &&
      nextHeightPx === session.latestHeightPx &&
      nextLeftPercent === session.latestLeftPercent
    ) {
      return;
    }

    session.latestWidthPercent = nextWidthPercent;
    session.latestHeightPx = nextHeightPx;
    session.latestLeftPercent = nextLeftPercent;
    session.hasChanged = true;

    if (session.targetEl) {
      applyBlockPreviewStyles(session.targetEl, {
        widthPercent: nextWidthPercent,
        minHeightPx: nextHeightPx,
        marginLeftPercent: nextLeftPercent,
        heightLocked: session.heightLocked,
        applyMargins: componentType !== 'ColumnBlock',
      });
    }

    setActiveDrag({ widthPercent: nextWidthPercent, heightPx: nextHeightPx, kind: session.kind });
  };

  const finishResize = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) return;

    e.stopPropagation();

    if (session.targetEl && session.savedStyles) {
      restoreBlockPreviewStyles(session.targetEl, session.savedStyles);
    }

    dragSessionRef.current = null;
    onResizeDraggingChange(false);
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
    // A locked ratio owns the height, so only compare it for free-form blocks.
    const heightChanged =
      session.ratio === null && session.latestHeightPx !== session.startHeightPx;
    const leftChanged = session.latestLeftPercent !== session.startLeftPercent;

    if (widthChanged || heightChanged || leftChanged) {
      livePuck.dispatch({
        type: 'replace',
        destinationIndex: liveSelector.index,
        destinationZone: liveSelector.zone,
        data: buildComponentDataWithDimensions(
          liveItem,
          session.latestWidthPercent,
          session.latestHeightPx,
          session.align,
          session.latestLeftPercent
        ),
        recordHistory: true,
      });
    }
  };

  const stopClick = (e: ReactPointerEvent<HTMLButtonElement>) => {
    e.stopPropagation();
  };

  return (
    <>
      {children}
      {isSelected && (
        <ColumnDividerHandles componentId={componentId} componentType={componentType} />
      )}
      {showResizeOverlay && (
        <div
          data-block-resize-selected={isSelected ? 'true' : undefined}
          className="pointer-events-none absolute inset-0"
        >
          {/* Subtle outline highlighting selected block */}
          <div className="pointer-events-none absolute inset-0 ring-1 ring-sky-500/80 ring-inset" />

          {/* Floating Dimension Status Badge */}
          {activeKind !== null && (
            <div
              role="status"
              aria-live="polite"
              className={cn(
                'pointer-events-none absolute z-50 rounded bg-neutral-900/90 px-2 py-0.5 font-mono text-[11px] font-semibold text-white shadow-md tabular-nums',
                activeKind === 'right' && 'right-4 top-1/2 -translate-y-1/2',
                activeKind === 'left' && 'left-4 top-1/2 -translate-y-1/2',
                activeKind === 'bottom' && 'bottom-6 left-1/2 -translate-x-1/2',
                activeKind === 'corner' && 'bottom-6 right-4',
                activeKind === 'corner-left' && 'bottom-6 left-4'
              )}
            >
              {activeKind === 'right' || activeKind === 'left'
                ? `${String(displayedWidthPercent)}%`
                : activeKind === 'bottom'
                  ? `${String(displayedHeightPx)}px`
                  : displayedHeightPx > 0
                    ? `${String(displayedWidthPercent)}% × ${String(displayedHeightPx)}px`
                    : `${String(displayedWidthPercent)}%`}
            </div>
          )}

          {/* Edge strips: width from either side, height from the bottom.
              A block with no vertical resize keeps both side strips and simply
              loses the bottom one, so it can still be narrowed or widened. */}
          <>
            {/* Requirement 2: Full-length right border resize strip (cursor: ew-resize anywhere) */}
            <button
              type="button"
              data-resize-handle="true"
              aria-label="Resize block width from right"
              title={`Resize width (${String(displayedWidthPercent)}%)`}
              className="group pointer-events-auto absolute top-0 right-0 bottom-4 w-2.5 cursor-ew-resize touch-none select-none focus:outline-none flex items-center justify-end"
              onPointerDown={(e) => {
                startDrag(e, 'right');
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={finishResize}
              onPointerCancel={finishResize}
              onClick={stopClick}
            >
              {/* Border hover highlight line */}
              <div className="absolute inset-y-0 right-0 w-0.5 bg-transparent group-hover:bg-sky-500 transition-colors" />
              {/* Center visual handle pill */}
              <div className="relative right-0 h-6 w-1 rounded-full border border-neutral-300 bg-white shadow-xs transition-colors group-hover:border-sky-500 group-hover:bg-sky-50" />
            </button>

            {/* Requirement 2: Full-length left border resize strip (cursor: ew-resize anywhere) */}
            <button
              type="button"
              data-resize-handle="true"
              aria-label="Resize block width from left"
              title={`Resize width (${String(displayedWidthPercent)}%)`}
              className="group pointer-events-auto absolute top-0 left-0 bottom-4 w-2.5 cursor-ew-resize touch-none select-none focus:outline-none flex items-center justify-start"
              onPointerDown={(e) => {
                startDrag(e, 'left');
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={finishResize}
              onPointerCancel={finishResize}
              onClick={stopClick}
            >
              {/* Border hover highlight line */}
              <div className="absolute inset-y-0 left-0 w-0.5 bg-transparent group-hover:bg-sky-500 transition-colors" />
              {/* Center visual handle pill */}
              <div className="relative left-0 h-6 w-1 rounded-full border border-neutral-300 bg-white shadow-xs transition-colors group-hover:border-sky-500 group-hover:bg-sky-50" />
            </button>

            {/* Requirement 2: Full-width bottom border resize strip (cursor: ns-resize anywhere) */}
            {canDragHeight && (
              <button
                type="button"
                data-resize-handle="true"
                aria-label="Resize block height"
                title={`Resize height (${String(displayedHeightPx)}px)`}
                className="group pointer-events-auto absolute bottom-0 left-0 right-4 h-2.5 cursor-ns-resize touch-none select-none focus:outline-none flex items-end justify-center"
                onPointerDown={(e) => {
                  startDrag(e, 'bottom');
                }}
                onPointerMove={handlePointerMove}
                onPointerUp={finishResize}
                onPointerCancel={finishResize}
                onClick={stopClick}
              >
                {/* Border hover highlight line */}
                <div className="absolute inset-x-0 bottom-0 h-0.5 bg-transparent group-hover:bg-sky-500 transition-colors" />
                {/* Center visual handle pill */}
                <div className="relative bottom-0 h-1 w-6 rounded-full border border-neutral-300 bg-white shadow-xs transition-colors group-hover:border-sky-500 group-hover:bg-sky-50" />
              </button>
            )}
          </>

          {/* Bottom-Right Corner Handle (cursor: nwse-resize) */}
          <button
            type="button"
            data-resize-handle="true"
            aria-label={
              heightLocked && lockedRatio === null
                ? 'Resize block width from bottom right'
                : 'Resize block width and height from bottom right'
            }
            title={
              displayedHeightPx > 0
                ? `Resize (${String(displayedWidthPercent)}% × ${String(displayedHeightPx)}px)`
                : `Resize width (${String(displayedWidthPercent)}%)`
            }
            className={cn(
              'group pointer-events-auto absolute right-0 bottom-0 flex h-4 w-4 touch-none items-end justify-end select-none focus:outline-none',
              heightLocked && lockedRatio === null ? 'cursor-ew-resize' : 'cursor-nwse-resize'
            )}
            onPointerDown={(e) => {
              startDrag(e, 'corner');
            }}
            onPointerMove={handlePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onClick={stopClick}
          >
            <div className="flex h-3.5 w-3.5 items-end justify-end rounded-tl-xs border-t border-l border-neutral-300 bg-white p-0.5 shadow-xs transition-colors group-hover:border-sky-500 group-hover:bg-sky-50">
              <svg
                width="8"
                height="8"
                viewBox="0 0 8 8"
                fill="none"
                aria-hidden="true"
                className="pointer-events-none block text-neutral-400 group-hover:text-sky-600"
              >
                <line
                  x1="1.5"
                  y1="7.5"
                  x2="7.5"
                  y2="1.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
                <line
                  x1="4.5"
                  y1="7.5"
                  x2="7.5"
                  y2="4.5"
                  stroke="currentColor"
                  strokeWidth="1.2"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </button>

          {/* Bottom-Left Corner Handle (media blocks only, cursor: nesw-resize) */}
          {showBottomLeftCorner && (
            <button
              type="button"
              data-resize-handle="true"
              aria-label="Resize block width and height from bottom left"
              title={
                displayedHeightPx > 0
                  ? `Resize (${String(displayedWidthPercent)}% × ${String(displayedHeightPx)}px)`
                  : `Resize width (${String(displayedWidthPercent)}%)`
              }
              className="group pointer-events-auto absolute bottom-0 left-0 flex h-4 w-4 cursor-nesw-resize touch-none items-end justify-start select-none focus:outline-none"
              onPointerDown={(e) => {
                startDrag(e, 'corner-left');
              }}
              onPointerMove={handlePointerMove}
              onPointerUp={finishResize}
              onPointerCancel={finishResize}
              onClick={stopClick}
            >
              <div className="flex h-3.5 w-3.5 items-end justify-start rounded-tr-xs border-t border-r border-neutral-300 bg-white p-0.5 shadow-xs transition-colors group-hover:border-sky-500 group-hover:bg-sky-50">
                <svg
                  width="8"
                  height="8"
                  viewBox="0 0 8 8"
                  fill="none"
                  aria-hidden="true"
                  className="pointer-events-none block rotate-90 text-neutral-400 group-hover:text-sky-600"
                >
                  <line
                    x1="1.5"
                    y1="7.5"
                    x2="7.5"
                    y2="1.5"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                  <line
                    x1="4.5"
                    y1="7.5"
                    x2="7.5"
                    y2="4.5"
                    stroke="currentColor"
                    strokeWidth="1.2"
                    strokeLinecap="round"
                  />
                </svg>
              </div>
            </button>
          )}
        </div>
      )}
    </>
  );
}
