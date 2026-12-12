import { useCallback, useState } from 'react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';
import { isSameItemSelector, type ItemSelectorLike } from '@/features/editor/utils/selection-utils';

const usePuckSelector = createUsePuck();

/**
 * Encodes a block's selection + drag state as a single primitive so unselected
 * blocks return `0` regardless of `state.appState.ui.isDragging` transitions:
 * - `0`: unselected
 * - `1`: selected while dragging
 * - `2`: selected and idle
 */
export type BlockToolbarSelectionMode = 0 | 1 | 2;

export function selectBlockToolbarMode(
  state: {
    appState: { ui: { itemSelector?: ItemSelectorLike; isDragging?: boolean } };
    getSelectorForId: (id: string) => ItemSelectorLike;
  },
  componentId: string
): BlockToolbarSelectionMode {
  if (!isSameItemSelector(state.appState.ui.itemSelector, state.getSelectorForId(componentId))) {
    return 0;
  }

  return state.appState.ui.isDragging ? 1 : 2;
}

/**
 * Returns a stable callback that selects `componentId` without recording
 * history, using only `useGetPuck()` with zero store selector subscriptions.
 */
export function useSelectBlock(componentId: string): () => void {
  const getPuck = useGetPuck();

  return useCallback(() => {
    const livePuck = getPuck();
    const liveSelector = livePuck.getSelectorForId(componentId);
    if (!liveSelector) return;
    if (isSameItemSelector(livePuck.appState.ui.itemSelector, liveSelector)) return;

    livePuck.dispatch({
      type: 'setUi',
      ui: { itemSelector: liveSelector },
      recordHistory: false,
    });
  }, [componentId, getPuck]);
}

/**
 * Tracks whether an editor block is the selected node and derives its floating
 * toolbar visibility, so media controls appear on selection instead of only
 * after a double-click. Dismissing the toolbar (outside press, Escape) keeps it
 * hidden until the block is selected or clicked again.
 */
export function useSelectedBlockToolbar(componentId: string) {
  const selectionMode = usePuckSelector((state) => selectBlockToolbarMode(state, componentId));
  const isSelected = selectionMode !== 0;
  const isDraggingSelected = selectionMode === 1;
  const [isDismissed, setIsDismissed] = useState(false);
  const [wasSelected, setWasSelected] = useState(isSelected);

  // Re-selecting the block (directly or after selecting a sibling) restores a
  // toolbar closed by an outside press or Escape. Adjusting during render avoids
  // an extra paint with the stale state.
  if (wasSelected !== isSelected) {
    setWasSelected(isSelected);
    if (isSelected) {
      setIsDismissed(false);
    }
  }

  const selectBlock = useSelectBlock(componentId);

  const closeToolbar = useCallback(() => {
    setIsDismissed(true);
  }, []);

  const openToolbar = useCallback(() => {
    setIsDismissed(false);
  }, []);

  return {
    isToolbarOpen: isSelected && !isDismissed && !isDraggingSelected,
    isSelected,
    selectBlock,
    closeToolbar,
    openToolbar,
  };
}
