import { type RefObject, useLayoutEffect, useState } from 'react';
import {
  computeToolbarPosition,
  getListeningDocuments,
  type ToolbarPosition,
} from '@/features/editor/utils/inline-text-utils';

const INITIAL_TOOLBAR_POSITION: ToolbarPosition = {
  top: -9999,
  left: -9999,
  placement: 'above',
};

type UseFloatingToolbarPositionOptions = {
  /** Element the toolbar is anchored to. */
  anchorRef: RefObject<HTMLElement | null>;
  /** Rendered toolbar element used for its measured size. */
  toolbarRef: RefObject<HTMLElement | null>;
  /** Only tracks position while the toolbar is open. */
  enabled: boolean;
};

/**
 * Keeps a fixed-position toolbar anchored above its block, clamped to the
 * viewport and flipped below when there is no room above. Listens to canvas
 * scroll, window resize, and size changes of both the anchor and toolbar.
 */
export function useFloatingToolbarPosition({
  anchorRef,
  toolbarRef,
  enabled,
}: UseFloatingToolbarPositionOptions): ToolbarPosition {
  const [position, setPosition] = useState<ToolbarPosition>(INITIAL_TOOLBAR_POSITION);

  useLayoutEffect(() => {
    if (!enabled) return;

    const anchorEl = anchorRef.current;
    if (!anchorEl) return;

    const view = anchorEl.ownerDocument.defaultView;
    const requestFrame = view?.requestAnimationFrame.bind(view) ?? requestAnimationFrame;
    const cancelFrame = view?.cancelAnimationFrame.bind(view) ?? cancelAnimationFrame;
    let frame = 0;

    const update = () => {
      const toolbarEl = toolbarRef.current;
      if (!toolbarEl) return;

      const anchorRect = anchorEl.getBoundingClientRect();
      const toolbarRect = toolbarEl.getBoundingClientRect();
      const viewportWidth = view?.innerWidth ?? anchorEl.ownerDocument.documentElement.clientWidth;
      const viewportHeight =
        view?.innerHeight ?? anchorEl.ownerDocument.documentElement.clientHeight;

      const next = computeToolbarPosition({
        anchorTop: anchorRect.top,
        anchorBottom: anchorRect.bottom,
        anchorLeft: anchorRect.left,
        anchorWidth: anchorRect.width,
        toolbarWidth: toolbarRect.width,
        toolbarHeight: toolbarRect.height,
        viewportWidth,
        viewportHeight,
      });

      setPosition((prev) =>
        prev.top === next.top && prev.left === next.left && prev.placement === next.placement
          ? prev
          : next
      );
    };

    const schedule = () => {
      cancelFrame(frame);
      frame = requestFrame(update);
    };

    update();

    const listeningDocs = getListeningDocuments(anchorEl);
    for (const doc of listeningDocs) {
      doc.addEventListener('scroll', schedule, true);
    }
    view?.addEventListener('resize', schedule);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    resizeObserver?.observe(anchorEl);
    if (toolbarRef.current) {
      resizeObserver?.observe(toolbarRef.current);
    }

    return () => {
      cancelFrame(frame);
      for (const doc of listeningDocs) {
        doc.removeEventListener('scroll', schedule, true);
      }
      view?.removeEventListener('resize', schedule);
      resizeObserver?.disconnect();
    };
  }, [anchorRef, toolbarRef, enabled]);

  return position;
}
