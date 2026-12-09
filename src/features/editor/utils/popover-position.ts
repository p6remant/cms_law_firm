export interface PopoverPositionInput {
  /** Viewport-relative top edge of the trigger button. */
  triggerTop: number;
  /** Viewport-relative bottom edge of the trigger button. */
  triggerBottom: number;
  /** Viewport-relative left edge of the trigger button. */
  triggerLeft: number;
  /** Natural height of the popover content (not the capped height). */
  popoverHeight: number;
  viewportWidth: number;
  viewportHeight: number;
  /** Preferred popover width, capped by the viewport. */
  preferredWidth: number;
  /** Space between the trigger and the popover. */
  gap?: number;
  /** Minimum distance kept from the viewport edges. */
  padding?: number;
}

export interface PopoverPosition {
  /** Viewport-relative top offset. */
  top: number;
  /** Viewport-relative left offset. */
  left: number;
  /** Resolved width, already capped to the viewport. */
  width: number;
  /** Height cap so the popover scrolls instead of overflowing the viewport. */
  maxHeight: number;
  placement: 'above' | 'below';
}

/**
 * Places a popover next to its trigger inside the viewport.
 *
 * The preferred side is below the trigger, flipped above when there is no room.
 * When neither side fits the popover goes to the roomier side with a capped
 * height, so it scrolls instead of being clipped by the canvas edge. The
 * horizontal position is clamped so a wide popover near the right edge shifts
 * left instead of overflowing.
 */
export function computePopoverPosition(input: PopoverPositionInput): PopoverPosition {
  const gap = input.gap ?? 4;
  const padding = input.padding ?? 8;

  const width = Math.max(
    0,
    Math.min(input.preferredWidth, Math.max(0, input.viewportWidth - padding * 2))
  );
  const maxLeft = Math.max(padding, input.viewportWidth - width - padding);
  const left = Math.min(Math.max(input.triggerLeft, padding), maxLeft);

  const belowTop = input.triggerBottom + gap;
  const aboveTop = input.triggerTop - gap - input.popoverHeight;
  const spaceBelow = input.viewportHeight - padding - input.triggerBottom - gap;
  const spaceAbove = input.triggerTop - padding - gap;

  const fitsBelow = belowTop + input.popoverHeight <= input.viewportHeight - padding;
  const fitsAbove = aboveTop >= padding;

  if (fitsBelow) {
    return { top: belowTop, left, width, maxHeight: input.popoverHeight, placement: 'below' };
  }

  if (fitsAbove) {
    return { top: aboveTop, left, width, maxHeight: input.popoverHeight, placement: 'above' };
  }

  // Neither side fits: pick the roomier side and cap the height there, so the
  // panel scrolls instead of overflowing the viewport.
  if (spaceBelow >= spaceAbove) {
    return {
      top: belowTop,
      left,
      width,
      maxHeight: Math.max(0, spaceBelow),
      placement: 'below',
    };
  }

  const cappedHeight = Math.max(0, spaceAbove);
  return {
    top: Math.max(padding, input.triggerTop - gap - cappedHeight),
    left,
    width,
    maxHeight: cappedHeight,
    placement: 'above',
  };
}
