import {
  COLUMNS_ROW_SLOT_KEYS,
  type ColumnsAlignItems,
  type ColumnsCount,
  type ColumnsRowSlotKey,
} from '@/features/editor/types';

export const MIN_COLUMN_COUNT = 1;
export const MAX_COLUMN_COUNT = 5;
export const MIN_ROW_COUNT = 1;
/** Must match the number of declared `rowN` slot fields in the block config. */
export const MAX_ROW_COUNT = COLUMNS_ROW_SLOT_KEYS.length;
export const DEFAULT_ROW_COUNT = 1;
/** Smallest share a column can keep while resizing or splitting. */
export const MIN_COLUMN_PERCENT = 10;

export const DEFAULT_COLUMNS_COUNT: ColumnsCount = 2;
export const DEFAULT_COLUMNS_GAP = 16;
export const DEFAULT_COLUMNS_ALIGN_ITEMS: ColumnsAlignItems = 'stretch';

/**
 * Tracks allowed per row once the container drops below the desktop step
 * (1024px), then the tablet step (768px). Kept in sync with the container
 * queries in `index.css` and `public-instance/src/app/globals.css`.
 */
export const COLUMNS_STEP_LG_MAX_TRACKS = 3;
export const COLUMNS_STEP_MD_MAX_TRACKS = 2;

export type ColumnPreset = {
  label: string;
  ratios: number[];
};

export function clampColumnCount(value: unknown): ColumnsCount {
  const numeric =
    typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : DEFAULT_COLUMNS_COUNT;

  return Math.min(MAX_COLUMN_COUNT, Math.max(MIN_COLUMN_COUNT, numeric)) as ColumnsCount;
}

export function isPositiveRatioArray(value: unknown): value is readonly number[] {
  return (
    Array.isArray(value) &&
    value.every(
      (ratio: unknown) => typeof ratio === 'number' && Number.isFinite(ratio) && ratio > 0
    )
  );
}

function roundRatio(value: number): number {
  return Math.round(value * 100) / 100;
}

/** Equal shares that add up to exactly 100. */
export function equalColumnRatios(count: number): number[] {
  const resolvedCount = clampColumnCount(count);
  const share = roundRatio(100 / resolvedCount);
  const ratios = Array.from({ length: resolvedCount }, () => share);
  const lastIndex = resolvedCount - 1;
  const lastShare = ratios[lastIndex] ?? share;
  ratios[lastIndex] = roundRatio(lastShare + (100 - share * resolvedCount));
  return ratios;
}

/**
 * Returns a positive ratio array of exactly `count` entries that sums to 100.
 * Falls back to equal shares when the stored value cannot describe the current
 * column count.
 */
export function normalizeColumnRatios(ratios: unknown, count: number): number[] {
  const resolvedCount = clampColumnCount(count);

  if (!isPositiveRatioArray(ratios) || ratios.length !== resolvedCount) {
    return equalColumnRatios(resolvedCount);
  }

  const total = ratios.reduce((sum, value) => sum + value, 0);
  if (total <= 0) {
    return equalColumnRatios(resolvedCount);
  }

  return ratios.map((value) => roundRatio((value / total) * 100));
}

/**
 * Lifts columns that would fall below the minimum share by borrowing the
 * difference from the widest column. Keeps the grid usable after a split.
 */
function ensureMinimumColumnWidths(ratios: readonly number[]): number[] {
  const next = [...ratios];
  let deficit = 0;

  for (let index = 0; index < next.length; index += 1) {
    const value = next[index] ?? 0;
    if (value < MIN_COLUMN_PERCENT) {
      deficit += MIN_COLUMN_PERCENT - value;
      next[index] = MIN_COLUMN_PERCENT;
    }
  }

  if (deficit <= 0) {
    return next;
  }

  let donorIndex = 0;
  let donorValue = next[0] ?? 0;
  for (let index = 1; index < next.length; index += 1) {
    const value = next[index] ?? 0;
    if (value > donorValue) {
      donorIndex = index;
      donorValue = value;
    }
  }

  next[donorIndex] = Math.max(MIN_COLUMN_PERCENT, roundRatio(donorValue - deficit));
  return next;
}

/**
 * Inserts a column after `index` by splitting that column's width in half, so
 * the surrounding layout keeps its proportions.
 */
export function addColumnAt(ratios: unknown, index: number, count: number): number[] | null {
  const resolvedCount = clampColumnCount(count);
  if (resolvedCount >= MAX_COLUMN_COUNT) {
    return null;
  }

  const normalized = normalizeColumnRatios(ratios, resolvedCount);
  const safeIndex = Math.min(Math.max(index, 0), resolvedCount - 1);
  const source = normalized[safeIndex] ?? 100 / resolvedCount;
  const half = roundRatio(source / 2);

  const next = [...normalized];
  next[safeIndex] = roundRatio(source - half);
  next.splice(safeIndex + 1, 0, half);

  return ensureMinimumColumnWidths(next);
}

/** Removes a column and redistributes its share across the remaining ones. */
export function removeColumnAt(ratios: unknown, index: number, count: number): number[] | null {
  const resolvedCount = clampColumnCount(count);
  if (resolvedCount <= MIN_COLUMN_COUNT) {
    return null;
  }

  const normalized = normalizeColumnRatios(ratios, resolvedCount);
  const safeIndex = Math.min(Math.max(index, 0), resolvedCount - 1);
  const next = normalized.filter((_, position) => position !== safeIndex);
  const total = next.reduce((sum, value) => sum + value, 0) || 100;

  return next.map((value) => roundRatio((value / total) * 100));
}

/** Reorders column widths, so a column keeps its share when it moves. */
export function moveColumn(
  ratios: unknown,
  from: number,
  to: number,
  count: number
): number[] | null {
  const resolvedCount = clampColumnCount(count);
  if (from === to || from < 0 || from >= resolvedCount || to < 0 || to >= resolvedCount) {
    return null;
  }

  const next = normalizeColumnRatios(ratios, resolvedCount);
  const [moved] = next.splice(from, 1);
  if (moved === undefined) {
    return null;
  }
  next.splice(to, 0, moved);
  return next;
}

function ratiosEqual(left: readonly number[], right: readonly number[]): boolean {
  if (left.length !== right.length) {
    return false;
  }

  return left.every((value, index) => Math.abs(value - (right[index] ?? 0)) < 0.5);
}

/** Width recipes offered by the floating toolbar for the current column count. */
export function getColumnPresets(count: number): ColumnPreset[] {
  const resolvedCount = clampColumnCount(count);
  const presets: ColumnPreset[] = [{ label: 'Equal', ratios: equalColumnRatios(resolvedCount) }];

  if (resolvedCount === 2) {
    presets.push(
      { label: '30 / 70', ratios: [30, 70] },
      { label: '25 / 75', ratios: [25, 75] },
      { label: '75 / 25', ratios: [75, 25] }
    );
  }

  if (resolvedCount === 3) {
    presets.push(
      { label: '50 / 25 / 25', ratios: [50, 25, 25] },
      { label: '25 / 50 / 25', ratios: [25, 50, 25] },
      { label: '25 / 25 / 50', ratios: [25, 25, 50] }
    );
  }

  return presets;
}

/** The preset label matching the current widths, or `null` when custom. */
export function matchColumnPreset(ratios: readonly number[], count: number): string | null {
  return (
    getColumnPresets(count).find((preset) => ratiosEqual(preset.ratios, ratios))?.label ?? null
  );
}

/** Grows to `toCount` by splitting the last column in half, repeatedly. */
export function growColumnRatios(ratios: unknown, fromCount: number, toCount: number): number[] {
  let current = clampColumnCount(fromCount);
  let next = normalizeColumnRatios(ratios, current);
  const target = clampColumnCount(toCount);

  while (current < target) {
    const grown = addColumnAt(next, current - 1, current);
    if (!grown) break;
    next = grown;
    current = (current + 1) as ColumnsCount;
  }

  return next;
}

/** Shrinks to `toCount` by dropping the last column, repeatedly. */
export function shrinkColumnRatios(ratios: unknown, fromCount: number, toCount: number): number[] {
  let current = clampColumnCount(fromCount);
  let next = normalizeColumnRatios(ratios, current);
  const target = clampColumnCount(toCount);

  while (current > target) {
    const shrunk = removeColumnAt(next, current - 1, current);
    if (!shrunk) break;
    next = shrunk;
    current = (current - 1) as ColumnsCount;
  }

  return next;
}

export function clampRowCount(value: unknown): number {
  const numeric =
    typeof value === 'number' && Number.isFinite(value) ? Math.round(value) : DEFAULT_ROW_COUNT;

  return Math.min(MAX_ROW_COUNT, Math.max(MIN_ROW_COUNT, numeric));
}

/** Reads every declared row slot as an array, filling missing rows with `[]`. */
export function readRowSlots(props: Record<string, unknown>): unknown[][] {
  return COLUMNS_ROW_SLOT_KEYS.map((key) => {
    const value = props[key];
    return Array.isArray(value) ? (value as unknown[]) : [];
  });
}

/** Blocks per row, used to count a column's cells across every band. */
export function getRowLengths(rowSlots: readonly (readonly unknown[])[]): number[] {
  return rowSlots.map((row) => row.length);
}

/** Number of blocks in column `index`, summed across every row. */
export function countColumnItems(rowLengths: readonly number[], index: number): number {
  if (!Number.isFinite(index) || index < 0) return 0;
  return rowLengths.reduce((total, length) => total + (length > index ? 1 : 0), 0);
}

/** Splits a flat item list into rows of `columnCount` cells. */
export function chunkIntoRows<T>(items: readonly T[], columnCount: number): T[][] {
  const size = clampColumnCount(columnCount);
  const rows: T[][] = [];

  for (let position = 0; position < items.length; position += size) {
    rows.push(items.slice(position, position + size));
  }

  return rows;
}

/** Drops one cell from a row. Ragged rows simply keep their remaining cells. */
export function removeColumnFromRow<T>(row: readonly T[], index: number): T[] {
  if (index < 0 || index >= row.length) return [...row];
  return row.filter((_, position) => position !== index);
}

/** Reorders one cell inside a row, so a column keeps its position everywhere. */
export function moveColumnInRow<T>(row: readonly T[], from: number, to: number): T[] {
  if (from === to || from < 0 || to < 0 || from >= row.length) return [...row];

  const next = [...row];
  const [moved] = next.splice(from, 1);
  if (moved === undefined) return [...row];
  next.splice(Math.min(to, next.length), 0, moved);
  return next;
}

/**
 * Converts the previous fixed-slot layout (`col1`…`col5`, each a vertical
 * list) into a row-major item list, so existing pages become a sensible grid.
 */
export function flattenLegacyColumnSlots(
  slots: readonly (readonly unknown[])[],
  count: number
): unknown[] {
  const resolvedCount = clampColumnCount(count);
  const rows = slots.reduce((max, slot) => Math.max(max, slot.length), 0);
  const flattened: unknown[] = [];

  for (let row = 0; row < rows; row += 1) {
    for (let column = 0; column < resolvedCount; column += 1) {
      const value = slots[column]?.[row];
      if (value !== undefined) {
        flattened.push(value);
      }
    }
  }

  return flattened;
}

export const LEGACY_COLUMN_KEYS = ['col1', 'col2', 'col3', 'col4', 'col5'] as const;

export type ColumnsDataPatch = {
  columnCount: ColumnsCount;
  columnRatios: number[];
  rows: number;
  /** Clears the pre-rows single slot once its content moved into `rowN`. */
  items?: undefined;
} & Partial<Record<ColumnsRowSlotKey, unknown[]>>;

/**
 * Repairs stored Columns props and migrates both older layouts into explicit
 * rows. Returns `null` when the stored props already match the row model.
 *
 * `rows` never shrinks below the last row that still holds blocks, so editing
 * the field can never hide content. Deleting a row goes through the block
 * actions, which clear the trailing slots in the same undoable step.
 */
export function normalizeColumnsData(props: Record<string, unknown>): ColumnsDataPatch | null {
  const count = clampColumnCount(props.columnCount);
  const ratios = props.columnRatios;
  const hasValidRatios = isPositiveRatioArray(ratios) && ratios.length === count;
  const rowSlots = readRowSlots(props);
  const requestedRows = clampRowCount(props.rows);

  const legacySlots = LEGACY_COLUMN_KEYS.map((key) => {
    const value = props[key];
    return Array.isArray(value) ? (value as unknown[]) : [];
  });
  const hasLegacySlots = LEGACY_COLUMN_KEYS.some((key) => Array.isArray(props[key]));
  const legacyItems = Array.isArray(props.items) ? (props.items as unknown[]) : [];

  const contentRows = rowSlots.reduce(
    (highest, row, index) => (row.length > 0 ? index + 1 : highest),
    0
  );
  const hasRowContent = contentRows > 0;

  const migrateLegacySlots = hasLegacySlots && !hasRowContent;
  const migrateLegacyItems = !migrateLegacySlots && !hasRowContent && legacyItems.length > 0;
  const effectiveRows = clampRowCount(Math.max(requestedRows, contentRows));

  if (
    !migrateLegacySlots &&
    !migrateLegacyItems &&
    props.columnCount === count &&
    props.rows === effectiveRows &&
    hasValidRatios
  ) {
    return null;
  }

  const migrated = migrateLegacySlots
    ? flattenLegacyColumnSlots(legacySlots, count)
    : migrateLegacyItems
      ? legacyItems
      : [];
  const chunked = chunkIntoRows(migrated, count);
  const rows = clampRowCount(Math.max(effectiveRows, chunked.length));

  const patch: ColumnsDataPatch = {
    columnCount: count,
    columnRatios: hasValidRatios ? [...ratios] : equalColumnRatios(count),
    rows,
  };

  for (let index = 0; index < chunked.length; index += 1) {
    const key = COLUMNS_ROW_SLOT_KEYS[index];
    if (!key) break;
    patch[key] = chunked[index] ?? [];
  }

  if (migrateLegacySlots || migrateLegacyItems) {
    patch.items = undefined;
  }

  return patch;
}

const LEGACY_PROP_KEYS = new Set<string>([...LEGACY_COLUMN_KEYS, 'stackAt']);

/**
 * Walks rendered Puck data and migrates every legacy Columns block. Used by
 * preview and published renderers, which do not run `resolveData`.
 */
export function migrateLegacyColumnsData<T>(data: T): T {
  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(visit);
    }
    if (!value || typeof value !== 'object') {
      return value;
    }

    const node = value as Record<string, unknown>;

    if (node.type === 'Columns' && node.props && typeof node.props === 'object') {
      const rawProps = node.props as Record<string, unknown>;
      const migratedProps = Object.fromEntries(
        Object.entries(rawProps).map(([key, prop]) => [key, visit(prop)])
      );
      const patch = normalizeColumnsData(migratedProps);
      if (!patch) {
        return { ...node, props: migratedProps };
      }

      const nextProps = Object.fromEntries(
        Object.entries({ ...migratedProps, ...patch }).filter(
          ([key, value]) => !LEGACY_PROP_KEYS.has(key) && value !== undefined
        )
      );

      return { ...node, props: nextProps };
    }

    return Object.fromEntries(Object.entries(node).map(([key, prop]) => [key, visit(prop)]));
  };

  return visit(data) as T;
}

/**
 * Ratio tracks use `minmax(0, Nfr)` so a wide child (long unbroken text, form
 * control, image) can never push a track past its share.
 */
export function buildGridTemplateColumns(ratios: readonly number[]): string {
  return ratios.map((ratio) => `minmax(0, ${String(Math.round(ratio * 100) / 100)}fr)`).join(' ');
}

/**
 * Equal track template capped at `maxTracks`. Used by the responsive step-down
 * so a 5-column block shows 3 equal columns per row on tablets instead of
 * squeezing five tracks.
 */
export function buildSteppedTemplate(count: number, maxTracks: number): string {
  const tracks = Math.max(1, Math.min(clampColumnCount(count), Math.max(1, maxTracks)));
  return `repeat(${String(tracks)}, minmax(0, 1fr))`;
}

/**
 * Step template for a block whose authored count already fits `maxTracks`:
 * keeps the authored ratios instead of equalizing them, so a 3-column
 * 50/25/25 layout is untouched at tablet width.
 */
export function buildStepTemplate(
  count: number,
  maxTracks: number,
  authoredTemplate: string
): string {
  return count > maxTracks ? buildSteppedTemplate(count, maxTracks) : authoredTemplate;
}

/**
 * Counts the tracks in a computed `grid-template-columns` value. Spaces inside
 * `minmax(...)`/`repeat(...)` do not start a new track.
 */
export function countGridTracks(template: string): number {
  let depth = 0;
  let tracks = 0;
  let inToken = false;

  for (const char of template) {
    if (char === '(') {
      depth += 1;
    } else if (char === ')') {
      depth = Math.max(0, depth - 1);
    }

    if (depth === 0 && /\s/.test(char)) {
      if (inToken) {
        tracks += 1;
        inToken = false;
      }
      continue;
    }

    inToken = true;
  }

  return inToken ? tracks + 1 : tracks;
}

export function formatDividerCenterLeft(
  cumulativeFraction: number,
  dividerIndex: number,
  columns: number,
  gap: number
): string {
  const totalGapPx = (columns - 1) * gap;
  const offsetPx = dividerIndex * gap + gap / 2;
  return `calc((100% - ${String(totalGapPx)}px) * ${String(cumulativeFraction)} + ${String(offsetPx)}px)`;
}
