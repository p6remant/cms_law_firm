import {
  type PointerEvent as ReactPointerEvent,
  type ReactNode,
  useEffect,
  useRef,
  useState,
} from 'react';
import { type ComponentData, useGetPuck, usePuck } from '@puckeditor/core';
import {
  buildComponentDataWithWidthPercent,
  calculateResizedWidthPercent,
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

type ResizeDragSession = {
  pointerId: number;
  startX: number;
  startWidthPercent: number;
  containerWidth: number;
  latestWidthPercent: number;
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

/**
 * Renders a textarea-style bottom-right corner resize grip over layout-enabled blocks
 * inside the /editor canvas, updating layout.widthPercent live and committing once on release.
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
  const [activeWidthPercent, setActiveWidthPercent] = useState<number | null>(null);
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

  const isDragging = activeWidthPercent !== null;
  const showResizeHandle = !appState.ui.isDragging && (isSelected || hover || isDragging);
  const displayedWidthPercent = activeWidthPercent ?? getComponentWidthPercent(currentItem);

  const handlePointerDown = (e: ReactPointerEvent<HTMLButtonElement>) => {
    if (e.pointerType === 'mouse' && e.button !== 0) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const puck = getPuck();
    const liveSelector = puck.getSelectorForId(componentId);
    const liveItem = liveSelector ? puck.getItemById(componentId) : undefined;
    if (!liveSelector || !liveItem) {
      return;
    }

    const startWidthPercent = getComponentWidthPercent(liveItem);
    const containerWidth = measureResizeContainerWidth(
      e.currentTarget,
      componentId,
      startWidthPercent
    );
    if (!Number.isFinite(containerWidth) || containerWidth <= 0) {
      return;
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
      pointerId: e.pointerId,
      startX: e.clientX,
      startWidthPercent,
      containerWidth,
      latestWidthPercent: startWidthPercent,
      hasChanged: false,
      initialItem: liveItem,
    };
    setActiveWidthPercent(startWidthPercent);
  };

  const handlePointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) {
      return;
    }

    e.preventDefault();
    e.stopPropagation();

    const nextWidthPercent = calculateResizedWidthPercent({
      startWidthPercent: session.startWidthPercent,
      deltaX: e.clientX - session.startX,
      containerWidth: session.containerWidth,
      edge: 'right',
    });

    setActiveWidthPercent(nextWidthPercent);

    if (nextWidthPercent === session.latestWidthPercent) {
      return;
    }

    session.latestWidthPercent = nextWidthPercent;
    session.hasChanged = true;

    const livePuck = getPuck();
    const liveSelector = livePuck.getSelectorForId(componentId);
    const liveItem = liveSelector ? livePuck.getItemById(componentId) : undefined;
    if (!liveSelector || !liveItem) {
      return;
    }

    dispatch({
      type: 'replace',
      destinationIndex: liveSelector.index,
      destinationZone: liveSelector.zone,
      data: buildComponentDataWithWidthPercent(liveItem, nextWidthPercent),
      recordHistory: false,
    });
  };

  const finishResize = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const session = dragSessionRef.current;
    if (!session || e.pointerId !== session.pointerId) {
      return;
    }

    e.stopPropagation();
    dragSessionRef.current = null;
    setActiveWidthPercent(null);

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
    if (!liveSelector || !liveItem) {
      return;
    }

    if (session.latestWidthPercent !== session.startWidthPercent) {
      dispatch({
        type: 'replace',
        destinationIndex: liveSelector.index,
        destinationZone: liveSelector.zone,
        data: buildComponentDataWithWidthPercent(liveItem, session.latestWidthPercent),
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

  return (
    <>
      {children}
      {showResizeHandle && (
        <div className="pointer-events-none absolute inset-0">
          {isDragging && (
            <div
              role="status"
              aria-live="polite"
              className="pointer-events-none absolute right-1.5 bottom-6 rounded bg-neutral-900 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white tabular-nums"
            >
              {activeWidthPercent}%
            </div>
          )}
          <button
            type="button"
            aria-label="Resize block width"
            title={`Resize block width (${String(displayedWidthPercent)}%)`}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={finishResize}
            onPointerCancel={finishResize}
            onClick={(e) => {
              e.stopPropagation();
            }}
            className={cn(
              'pointer-events-auto absolute right-0 bottom-0 flex h-5 w-5 cursor-nwse-resize touch-none items-end justify-end rounded-tl-xs border-t border-l border-neutral-300/90 bg-white/95 p-0.5 text-neutral-700 transition-opacity select-none hover:bg-white hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-sky-600'
            )}
          >
            <svg
              width="12"
              height="12"
              viewBox="0 0 12 12"
              fill="none"
              aria-hidden="true"
              className="pointer-events-none block"
            >
              <line
                x1="3"
                y1="11"
                x2="11"
                y2="3"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <line
                x1="6.5"
                y1="11"
                x2="11"
                y2="6.5"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
              <line
                x1="10"
                y1="11"
                x2="11"
                y2="10"
                stroke="currentColor"
                strokeWidth="1.25"
                strokeLinecap="round"
              />
            </svg>
          </button>
        </div>
      )}
    </>
  );
}
