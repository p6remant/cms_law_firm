import { useCallback } from 'react';
import { useGetPuck } from '@puckeditor/core';

/**
 * Returns a dispatcher that merges a partial prop patch into the live Puck node
 * with the given id. Used by floating media toolbars so edits apply to the
 * current node even when the rendered props are stale.
 */
export function useBlockPropsUpdater(id: string) {
  const getPuck = useGetPuck();

  return useCallback(
    (patch: Record<string, unknown>) => {
      const livePuck = getPuck();
      const liveSelector = livePuck.getSelectorForId(id);
      if (!liveSelector) return;

      const liveItem = livePuck.getItemById(id);
      if (!liveItem) return;

      livePuck.dispatch({
        type: 'replace',
        destinationIndex: liveSelector.index,
        destinationZone: liveSelector.zone,
        data: {
          ...liveItem,
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          props: {
            ...liveItem.props,
            ...patch,
          },
        },
        recordHistory: true,
      });
    },
    [getPuck, id]
  );
}
