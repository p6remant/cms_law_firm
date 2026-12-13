import { useCallback } from 'react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';

const usePuckSelector = createUsePuck();

/**
 * Duplicate/delete/move/parent actions shared by every editor block toolbar.
 *
 * Every action re-reads the live Puck selector at call time so it keeps working
 * after Puck re-renders the block, and every structural action is recorded in
 * history so Ctrl+Z undoes it. Selection changes are never recorded.
 */
export function useBlockToolbarActions(componentId: string) {
  const getPuck = useGetPuck();
  // Puck's `getItemById` does `nodes[id].data` with no guard — an empty id
  // throws "Cannot read properties of undefined (reading 'data')".
  const hasComponentId = componentId.trim().length > 0;

  const canDuplicate = usePuckSelector((state) => {
    if (!hasComponentId) return false;
    const item = state.getItemById(componentId);
    return item ? state.getPermissions({ item }).duplicate : false;
  });
  const canDelete = usePuckSelector((state) => {
    if (!hasComponentId) return false;
    const item = state.getItemById(componentId);
    return item ? state.getPermissions({ item }).delete : false;
  });

  /**
   * The immediately enclosing block, or `null` for a top-level block. Puck's own
   * action bar hides "Select parent" for root-level areas, so mirror that here.
   */
  const parentType = usePuckSelector((state) => {
    if (!hasComponentId) return null;
    const parent = state.getParentById(componentId);
    if (!parent || parent.type === 'root') return null;
    return typeof parent.props.id === 'string' ? parent.type : null;
  });
  const canSelectParent = parentType !== null;
  const parentLabel = usePuckSelector((state) =>
    parentType ? (state.config.components[parentType]?.label ?? 'parent') : ''
  );

  const index = usePuckSelector((state) =>
    hasComponentId ? (state.getSelectorForId(componentId)?.index ?? -1) : -1
  );
  const canMoveUp = index > 0;
  const canMoveDown = usePuckSelector((state) => {
    if (!hasComponentId) return false;
    const selector = state.getSelectorForId(componentId);
    if (!selector) return false;
    return Boolean(state.getItemBySelector({ index: selector.index + 1, zone: selector.zone }));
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

  const moveBlockUp = useCallback(() => {
    const livePuck = getPuck();
    const selector = livePuck.getSelectorForId(componentId);
    if (!selector || selector.index <= 0) return;

    livePuck.dispatch({
      type: 'reorder',
      sourceIndex: selector.index,
      destinationIndex: selector.index - 1,
      destinationZone: selector.zone,
      recordHistory: true,
    });
  }, [componentId, getPuck]);

  const moveBlockDown = useCallback(() => {
    const livePuck = getPuck();
    const selector = livePuck.getSelectorForId(componentId);
    if (!selector) return;
    if (!livePuck.getItemBySelector({ index: selector.index + 1, zone: selector.zone })) return;

    livePuck.dispatch({
      type: 'reorder',
      sourceIndex: selector.index,
      destinationIndex: selector.index + 1,
      destinationZone: selector.zone,
      recordHistory: true,
    });
  }, [componentId, getPuck]);

  const selectParent = useCallback(() => {
    const livePuck = getPuck();
    const parent = livePuck.getParentById(componentId);
    const parentId = parent?.props.id;
    if (typeof parentId !== 'string') return;

    const selector = livePuck.getSelectorForId(parentId);
    if (!selector) return;

    livePuck.dispatch({
      type: 'setUi',
      ui: { itemSelector: selector },
      recordHistory: false,
    });
  }, [componentId, getPuck]);

  return {
    canDuplicate,
    canDelete,
    duplicateBlock,
    deleteBlock,
    canMoveUp,
    canMoveDown,
    moveBlockUp,
    moveBlockDown,
    canSelectParent,
    parentLabel,
    selectParent,
  };
}
