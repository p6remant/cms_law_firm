import { useCallback } from 'react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';

const usePuckSelector = createUsePuck();

/**
 * Duplicate/delete actions for the media block toolbars. Both read a fresh
 * selector at call time so they keep working after Puck re-renders the block,
 * and both are recorded in history so Ctrl+Z undoes them.
 */
export function useBlockToolbarActions(componentId: string) {
  const getPuck = useGetPuck();

  const canDuplicate = usePuckSelector((state) => {
    const item = state.getItemById(componentId);
    return item ? state.getPermissions({ item }).duplicate : false;
  });
  const canDelete = usePuckSelector((state) => {
    const item = state.getItemById(componentId);
    return item ? state.getPermissions({ item }).delete : false;
  });

  const duplicateBlock = useCallback(() => {
    const livePuck = getPuck();
    const selector = livePuck.getSelectorForId(componentId);
    if (!selector) return;

    livePuck.dispatch({
      type: 'duplicate',
      sourceIndex: selector.index,
      sourceZone: selector.zone,
      recordHistory: true,
    });
  }, [componentId, getPuck]);

  const deleteBlock = useCallback(() => {
    const livePuck = getPuck();
    const selector = livePuck.getSelectorForId(componentId);
    if (!selector) return;

    livePuck.dispatch({
      type: 'remove',
      index: selector.index,
      zone: selector.zone,
      recordHistory: true,
    });
  }, [componentId, getPuck]);

  return {
    canDuplicate,
    canDelete,
    duplicateBlock,
    deleteBlock,
  };
}
