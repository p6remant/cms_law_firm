import { useCallback, useState } from 'react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';
import { isSameItemSelector } from '@/features/editor/utils/selection-utils';

const usePuckSelector = createUsePuck();

/**
 * Tracks whether an editor block is the selected node and derives its floating
 * toolbar visibility, so media controls appear on selection instead of only
 * after a double-click. Dismissing the toolbar (outside press, Escape) keeps it
 * hidden until the block is selected or clicked again.
 */
export function useSelectedBlockToolbar(componentId: string) {
  const getPuck = useGetPuck();
  const isSelected = usePuckSelector((state) =>
    isSameItemSelector(state.appState.ui.itemSelector, state.getSelectorForId(componentId))
  );
  const isDragging = usePuckSelector((state) => state.appState.ui.isDragging);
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

  /** Selects this block without recording history, if it is not selected yet. */
  const selectBlock = useCallback(() => {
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

  const closeToolbar = useCallback(() => {
    setIsDismissed(true);
  }, []);

  const openToolbar = useCallback(() => {
    setIsDismissed(false);
  }, []);

  return {
    isToolbarOpen: isSelected && !isDismissed && !isDragging,
    isSelected,
    selectBlock,
    closeToolbar,
    openToolbar,
  };
}
