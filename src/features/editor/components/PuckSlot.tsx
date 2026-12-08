import type { CSSProperties } from 'react';
import type { PuckContext } from '@puckeditor/core';

type PuckSlotProps = {
  puck: PuckContext;
  zone: string;
  className?: string;
  style?: CSSProperties;
  /** Height reserved for an empty slot so it stays a usable drop target. */
  minEmptyHeight?: number | CSSProperties['minHeight'];
};

/**
 * Renders a slot through Puck's stable dropzone element instead of the
 * per-render `Slot` prop. Puck re-creates the `Slot` function whenever the
 * slot content changes, which remounts the whole subtree and drops inline-edit
 * focus and in-progress resize drags. The dropzone element type is stable, so
 * typing inside a nested block no longer tears the subtree down.
 *
 * Edit mode only: the render-mode dropzone reads `data.zones`, which inline
 * slot content does not populate. Published renderers use the slot props.
 */
export function PuckSlot({ puck, zone, className, style, minEmptyHeight }: PuckSlotProps) {
  // `renderDropZone` is deprecated in favour of slot props, but it is the only
  // API that keeps the rendered element type stable across content changes.
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const renderDropZone = puck.renderDropZone;

  return <>{renderDropZone({ zone, className, style, minEmptyHeight })}</>;
}
