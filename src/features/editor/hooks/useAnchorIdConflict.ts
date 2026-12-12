import { useMemo } from 'react';
import { createUsePuck } from '@puckeditor/core';
import { collectAnchorIdCounts, sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';

const usePuckSelector = createUsePuck();

export type AnchorIdConflict = {
  isDuplicate: boolean;
  /** How many other blocks already claim this id. */
  conflictCount: number;
};

export type AnchorConflictSelectorState = {
  appState: {
    data: unknown;
    ui: {
      isDragging?: boolean;
    };
  };
};

/**
 * Pure selector helper returning how many other blocks claim `sanitizedAnchorId`.
 * Short-circuits to `0` without traversing `state.appState.data` when the anchor
 * is empty or while Puck is actively dragging.
 */
export function selectAnchorIdConflictCount(
  state: AnchorConflictSelectorState,
  componentId: string,
  sanitizedAnchorId: string
): number {
  if (!sanitizedAnchorId || state.appState.ui.isDragging) {
    return 0;
  }

  const counts = collectAnchorIdCounts(state.appState.data, { excludeComponentId: componentId });
  return counts.get(sanitizedAnchorId) ?? 0;
}

/**
 * Reports whether an anchor id is already claimed by another block on the page.
 * The block's own anchor is excluded, so an unchanged value never warns about
 * itself while a freshly typed duplicate still does.
 */
export function useAnchorIdConflict(componentId: string, anchorId: string): AnchorIdConflict {
  const sanitized = sanitizeAnchorId(anchorId);
  const conflictCount = usePuckSelector((state) =>
    selectAnchorIdConflictCount(state, componentId, sanitized)
  );

  return useMemo(() => ({ isDuplicate: conflictCount > 0, conflictCount }), [conflictCount]);
}
