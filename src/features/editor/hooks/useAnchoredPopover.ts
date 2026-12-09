import { type RefObject, useLayoutEffect, useState } from 'react';
import {
  computePopoverPosition,
  type PopoverPosition,
} from '@/features/editor/utils/popover-position';
import { getListeningDocuments } from '@/features/editor/utils/inline-text-utils';

type PopoverState = PopoverPosition & { ready: boolean };

type UseAnchoredPopoverOptions = {
  /** Toolbar button the popover is anchored to. */
  triggerRef: RefObject<HTMLElement | null>;
  /** Rendered popover, measured for its natural content height. */
  popoverRef: RefObject<HTMLElement | null>;
  /** Only tracks position while the popover is open. */
  enabled: boolean;
  preferredWidth: number;
};

/**
 * Keeps a fixed-position popover next to its trigger and inside the viewport.
 *
 * The popover renders hidden until the first measurement, then follows canvas
 * scroll, window resize, and content size changes (for example a validation
 * warning appearing inside the panel). The height cap comes from
 * {@link computePopoverPosition}, so a panel opened at the canvas edge scrolls
 * instead of being clipped.
 */
export function useAnchoredPopover({
  triggerRef,
  popoverRef,
  enabled,
  preferredWidth,
}: UseAnchoredPopoverOptions): PopoverState {
  const [state, setState] = useState<PopoverState>({
    top: 0,
    left: 0,
    width: preferredWidth,
    maxHeight: 0,
    placement: 'below',
    ready: false,
  });

  useLayoutEffect(() => {
    if (!enabled) return;

    const triggerEl = triggerRef.current;
    if (!triggerEl) return;

    const view = triggerEl.ownerDocument.defaultView;
    const requestFrame = view?.requestAnimationFrame.bind(view) ?? requestAnimationFrame;
    const cancelFrame = view?.cancelAnimationFrame.bind(view) ?? cancelAnimationFrame;
    let frame = 0;

    const update = () => {
      const popoverEl = popoverRef.current;
      if (!popoverEl) return;

      const triggerRect = triggerEl.getBoundingClientRect();
      const viewportWidth = view?.innerWidth ?? triggerEl.ownerDocument.documentElement.clientWidth;
      const viewportHeight =
        view?.innerHeight ?? triggerEl.ownerDocument.documentElement.clientHeight;

      const next = computePopoverPosition({
        triggerTop: triggerRect.top,
        triggerBottom: triggerRect.bottom,
        triggerLeft: triggerRect.left,
        // scrollHeight ignores the current maxHeight cap, so the measurement is
        // stable across re-runs.
        popoverHeight: popoverEl.scrollHeight,
        viewportWidth,
        viewportHeight,
        preferredWidth,
      });

      setState((prev) =>
        prev.ready &&
        prev.top === next.top &&
        prev.left === next.left &&
        prev.width === next.width &&
        prev.maxHeight === next.maxHeight &&
        prev.placement === next.placement
          ? prev
          : { ...next, ready: true }
      );
    };

    const schedule = () => {
      cancelFrame(frame);
      frame = requestFrame(update);
    };

    update();

    const listeningDocs = getListeningDocuments(triggerEl);
    for (const doc of listeningDocs) {
      doc.addEventListener('scroll', schedule, true);
    }
    view?.addEventListener('resize', schedule);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    resizeObserver?.observe(triggerEl);
    if (popoverRef.current) {
      resizeObserver?.observe(popoverRef.current);
    }

    return () => {
      cancelFrame(frame);
      for (const doc of listeningDocs) {
        doc.removeEventListener('scroll', schedule, true);
      }
      view?.removeEventListener('resize', schedule);
      resizeObserver?.disconnect();
    };
  }, [enabled, popoverRef, preferredWidth, triggerRef]);

  return state;
}
