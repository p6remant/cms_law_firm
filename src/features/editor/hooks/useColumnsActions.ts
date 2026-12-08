import { useCallback } from 'react';
import { type ComponentData, useGetPuck } from '@puckeditor/core';
import { COLUMNS_ROW_SLOT_KEYS, type ColumnsAlignItems } from '@/features/editor/types';
import {
  LEGACY_COLUMN_KEYS,
  MAX_COLUMN_COUNT,
  MAX_ROW_COUNT,
  MIN_COLUMN_COUNT,
  MIN_ROW_COUNT,
  addColumnAt,
  clampColumnCount,
  clampRowCount,
  growColumnRatios,
  moveColumn as moveColumnRatio,
  moveColumnInRow,
  normalizeColumnRatios,
  normalizeColumnsData,
  readRowSlots,
  removeColumnAt as removeColumnRatio,
  removeColumnFromRow,
  shrinkColumnRatios,
} from '@/features/editor/utils/columns-utils';

const LEGACY_PROP_KEYS = new Set<string>([...LEGACY_COLUMN_KEYS, 'stackAt', 'items']);

function getRecord(value: unknown): Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
    ? (value as Record<string, unknown>)
    : {};
}

/** Writes every declared row slot back, so a patch always describes the grid. */
function rowsToProps(rows: readonly (readonly unknown[])[]): Record<string, unknown> {
  return Object.fromEntries(COLUMNS_ROW_SLOT_KEYS.map((key, index) => [key, rows[index] ?? []]));
}

/**
 * Computes the props patch for a row-count change. Growing only raises the
 * count; shrinking clears the trailing slots in the same undoable step so the
 * removed band's blocks cannot linger invisibly.
 */
function computeRowCountPatch(
  props: Record<string, unknown>,
  target: number
): Record<string, unknown> | null {
  const current = clampRowCount(props.rows);
  const next = clampRowCount(target);
  if (next === current) return null;

  const patch: Record<string, unknown> = { rows: next };
  if (next < current) {
    for (let index = next; index < current; index += 1) {
      const key = COLUMNS_ROW_SLOT_KEYS[index];
      if (key) {
        patch[key] = [];
      }
    }
  }

  return patch;
}

/**
 * Column and row structure operations shared by the floating toolbar, the
 * column header menus, and the sidebar fields. Every action reads the live Puck
 * node, computes the next props, and records one history entry so a single undo
 * reverts the whole change.
 */
export function useColumnsActions(componentId: string) {
  const getPuck = useGetPuck();

  const applyPatch = useCallback(
    (compute: (props: Record<string, unknown>) => Record<string, unknown> | null) => {
      const livePuck = getPuck();
      const selector = livePuck.getSelectorForId(componentId);
      const liveItem = selector ? livePuck.getItemById(componentId) : undefined;
      if (!selector || !liveItem) return;

      const rawProps = getRecord(liveItem.props);
      // Migrate legacy props first: an action on an un-migrated block must never
      // drop the old `col1…col5` / `items` content.
      const migration = normalizeColumnsData(rawProps);
      const props = migration ? { ...rawProps, ...migration } : rawProps;

      const patch = compute(props);
      if (!patch) return;

      const nextProps = Object.fromEntries(
        Object.entries({ ...props, ...patch }).filter(
          ([key, value]) => !LEGACY_PROP_KEYS.has(key) && value !== undefined
        )
      );

      livePuck.dispatch({
        type: 'replace',
        destinationIndex: selector.index,
        destinationZone: selector.zone,
        data: {
          ...liveItem,
          props: nextProps,
        } as unknown as ComponentData,
        recordHistory: true,
      });
    },
    [componentId, getPuck]
  );

  /** Appends a column at the end. Every row gains a cell at the new index. */
  const addColumn = useCallback(() => {
    applyPatch((props) => {
      const count = clampColumnCount(props.columnCount);
      if (count >= MAX_COLUMN_COUNT) return null;

      const ratios = addColumnAt(props.columnRatios, count - 1, count);
      if (!ratios) return null;

      return { columnCount: count + 1, columnRatios: ratios };
    });
  }, [applyPatch]);

  /**
   * Removes a whole column: that cell is dropped from every row and the freed
   * width is shared by the surviving columns.
   */
  const removeColumnAt = useCallback(
    (index: number) => {
      applyPatch((props) => {
        const count = clampColumnCount(props.columnCount);
        if (count <= MIN_COLUMN_COUNT) return null;

        const ratios = removeColumnRatio(props.columnRatios, index, count);
        if (!ratios) return null;

        const rows = readRowSlots(props).map((row) => removeColumnFromRow(row, index));

        return {
          columnCount: count - 1,
          columnRatios: ratios,
          ...rowsToProps(rows),
        };
      });
    },
    [applyPatch]
  );

  const removeLastColumn = useCallback(() => {
    applyPatch((props) => {
      const count = clampColumnCount(props.columnCount);
      if (count <= MIN_COLUMN_COUNT) return null;

      const ratios = removeColumnRatio(props.columnRatios, count - 1, count);
      if (!ratios) return null;

      const rows = readRowSlots(props).map((row) => removeColumnFromRow(row, count - 1));

      return {
        columnCount: count - 1,
        columnRatios: ratios,
        ...rowsToProps(rows),
      };
    });
  }, [applyPatch]);

  /** Moves a whole column (and its width) to a new position in every row. */
  const moveColumnTo = useCallback(
    (from: number, to: number) => {
      applyPatch((props) => {
        const count = clampColumnCount(props.columnCount);
        const ratios = moveColumnRatio(props.columnRatios, from, to, count);
        if (!ratios) return null;

        const rows = readRowSlots(props).map((row) => moveColumnInRow(row, from, to));

        return {
          columnRatios: ratios,
          ...rowsToProps(rows),
        };
      });
    },
    [applyPatch]
  );

  /**
   * Sets the column count. Growing adds a track at the end; shrinking drops the
   * trailing column (and its cells) from every row.
   */
  const setColumnCount = useCallback(
    (next: number) => {
      applyPatch((props) => {
        const current = clampColumnCount(props.columnCount);
        const target = clampColumnCount(next);
        if (target === current) return null;

        if (target > current) {
          return {
            columnCount: target,
            columnRatios: growColumnRatios(props.columnRatios, current, target),
          };
        }

        let rows = readRowSlots(props);
        let remaining = current;
        while (remaining > target) {
          rows = rows.map((row) => removeColumnFromRow(row, remaining - 1));
          remaining -= 1;
        }

        return {
          columnCount: target,
          columnRatios: shrinkColumnRatios(props.columnRatios, current, target),
          ...rowsToProps(rows),
        };
      });
    },
    [applyPatch]
  );

  const setColumnRatios = useCallback(
    (ratios: readonly number[]) => {
      applyPatch((props) => ({
        columnRatios: normalizeColumnRatios(ratios, clampColumnCount(props.columnCount)),
      }));
    },
    [applyPatch]
  );

  const setGap = useCallback(
    (gap: number) => {
      applyPatch(() => ({ gap: Math.min(64, Math.max(0, Math.round(gap))) }));
    },
    [applyPatch]
  );

  const setAlignItems = useCallback(
    (alignItems: ColumnsAlignItems) => {
      applyPatch(() => ({ alignItems }));
    },
    [applyPatch]
  );

  /** Sets the visible row bands, clearing any trailing bands it removes. */
  const setRowCount = useCallback(
    (next: number) => {
      applyPatch((props) => computeRowCountPatch(props, next));
    },
    [applyPatch]
  );

  const addRow = useCallback(() => {
    applyPatch((props) => computeRowCountPatch(props, clampRowCount(props.rows) + 1));
  }, [applyPatch]);

  const removeLastRow = useCallback(() => {
    applyPatch((props) => computeRowCountPatch(props, clampRowCount(props.rows) - 1));
  }, [applyPatch]);

  return {
    addColumn,
    removeColumnAt,
    removeLastColumn,
    moveColumnTo,
    setColumnCount,
    setColumnRatios,
    setGap,
    setAlignItems,
    setRowCount,
    addRow,
    removeLastRow,
    limits: {
      maxColumns: MAX_COLUMN_COUNT,
      minColumns: MIN_COLUMN_COUNT,
      maxRows: MAX_ROW_COUNT,
      minRows: MIN_ROW_COUNT,
    },
  };
}
