import type { ReactNode } from 'react';
import { ActionBar } from '@puckeditor/core';
import { CUSTOM_ACTION_BAR_LABELS } from '@/features/editor/utils/custom-action-bar';

export type MediaActionBarProps = {
  label?: string;
  children?: ReactNode;
  parentAction?: ReactNode;
  dragHandle?: ReactNode;
  dragHandleRef?: (element: Element | null) => void;
};

/**
 * Mirrors Puck's default action bar for every block, but renders nothing for
 * the media blocks that carry the same actions in their own toolbar. This
 * avoids stacking two identical bars above Image Box, Video Box, and Map.
 */
export function MediaActionBar({ label, children, parentAction, dragHandle }: MediaActionBarProps) {
  if (label && CUSTOM_ACTION_BAR_LABELS.has(label)) {
    // Puck requires an element; an empty fragment renders no bar at all.
    return <></>;
  }

  return (
    <ActionBar>
      <ActionBar.Group>
        {parentAction}
        {label ? <ActionBar.Label label={label} /> : null}
      </ActionBar.Group>
      <ActionBar.Group>{children}</ActionBar.Group>
      {dragHandle ? <ActionBar.Group>{dragHandle}</ActionBar.Group> : null}
    </ActionBar>
  );
}
