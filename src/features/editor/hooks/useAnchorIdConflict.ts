import { useMemo } from 'react';
import { createUsePuck } from '@puckeditor/core';
import { collectAnchorIdCounts, sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';

const usePuckSelector = createUsePuck();

export type AnchorIdConflict = {
  isDuplicate: boolean;
  /** How many other blocks already claim this id. */
  conflictCount: number;
};

/**
 * Reports whether an anchor id is already claimed by another block on the page.
 * The block's own anchor is excluded, so an unchanged value never warns about
 * itself while a freshly typed duplicate still does.
 */
export function useAnchorIdConflict(componentId: string, anchorId: string): AnchorIdConflict {
  const data = usePuckSelector((state) => state.appState.data);

  return useMemo(() => {
    const sanitized = sanitizeAnchorId(anchorId);
    if (!sanitized) {
      return { isDuplicate: false, conflictCount: 0 };
    }

    const counts = collectAnchorIdCounts(data, { excludeComponentId: componentId });
    const conflictCount = counts.get(sanitized) ?? 0;
    return { isDuplicate: conflictCount > 0, conflictCount };
  }, [anchorId, componentId, data]);
}
