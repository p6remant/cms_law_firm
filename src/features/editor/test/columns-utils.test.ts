import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  COLUMNS_STEP_LG_MAX_TRACKS,
  COLUMNS_STEP_MD_MAX_TRACKS,
  DEFAULT_ROW_COUNT,
  MAX_COLUMN_COUNT,
  MAX_ROW_COUNT,
  MIN_COLUMN_COUNT,
  MIN_COLUMN_PERCENT,
  MIN_ROW_COUNT,
  addColumnAt,
  buildGridTemplateColumns,
  buildStepTemplate,
  buildSteppedTemplate,
  chunkIntoRows,
  clampColumnCount,
  clampRowCount,
  countColumnItems,
  countGridTracks,
  equalColumnRatios,
  flattenLegacyColumnSlots,
  formatDividerCenterLeft,
  getColumnPresets,
  getRowLengths,
  growColumnRatios,
  matchColumnPreset,
  migrateLegacyColumnsData,
  moveColumn,
  moveColumnInRow,
  normalizeColumnRatios,
  normalizeColumnsData,
  readRowSlots,
  removeColumnAt,
  removeColumnFromRow,
  shrinkColumnRatios,
} from '../utils/columns-utils.ts';

const sum = (values: readonly number[]) => values.reduce((total, value) => total + value, 0);

void describe('columns-utils', () => {
  void describe('clampColumnCount', () => {
    void it('keeps counts inside the supported range', () => {
      assert.strictEqual(clampColumnCount(0), MIN_COLUMN_COUNT);
      assert.strictEqual(clampColumnCount(9), MAX_COLUMN_COUNT);
      assert.strictEqual(clampColumnCount(3), 3);
      assert.strictEqual(clampColumnCount(2.6), 3);
    });

    void it('falls back to two columns for invalid values', () => {
      assert.strictEqual(clampColumnCount(undefined), 2);
      assert.strictEqual(clampColumnCount('3'), 2);
      assert.strictEqual(clampColumnCount(Number.NaN), 2);
    });
  });

  void describe('ratios', () => {
    void it('produces equal ratios that add up to 100', () => {
      for (let count = 1; count <= MAX_COLUMN_COUNT; count += 1) {
        const ratios = equalColumnRatios(count);
        assert.strictEqual(ratios.length, count);
        assert.ok(Math.abs(sum(ratios) - 100) < 0.001);
      }
    });

    void it('renormalizes stored ratios and repairs invalid ones', () => {
      assert.deepStrictEqual(normalizeColumnRatios([50, 25, 25], 3), [50, 25, 25]);
      assert.deepStrictEqual(normalizeColumnRatios([2, 1], 2), [66.67, 33.33]);
      assert.deepStrictEqual(normalizeColumnRatios([50, 50], 3), equalColumnRatios(3));
      assert.deepStrictEqual(normalizeColumnRatios([0, 0], 2), equalColumnRatios(2));
      assert.deepStrictEqual(normalizeColumnRatios(undefined, 2), [50, 50]);
    });
  });

  void describe('column resizing', () => {
    void it('splits a column in half when adding one', () => {
      assert.deepStrictEqual(addColumnAt([50, 50], 0, 2), [25, 25, 50]);
      assert.deepStrictEqual(addColumnAt([50, 25, 25], 1, 3), [50, 12.5, 12.5, 25]);
    });

    void it('refuses to add past the maximum count', () => {
      assert.strictEqual(addColumnAt(equalColumnRatios(5), 4, 5), null);
    });

    void it('redistributes a removed column width across the rest', () => {
      assert.deepStrictEqual(removeColumnAt([50, 25, 25], 1, 3), [66.67, 33.33]);
      assert.deepStrictEqual(removeColumnAt([20, 20, 20, 20, 20], 0, 5), [25, 25, 25, 25]);
    });

    void it('keeps every column at the minimum share', () => {
      const ratios = addColumnAt([95, 5], 0, 2);
      assert.ok(ratios);
      assert.ok(ratios.every((ratio) => ratio >= MIN_COLUMN_PERCENT));
    });

    void it('moves a width with its column', () => {
      assert.deepStrictEqual(moveColumn([50, 25, 25], 2, 0, 3), [25, 50, 25]);
      assert.strictEqual(moveColumn([50, 50], 0, 0, 2), null);
    });

    void it('grows and shrinks in whole steps that still sum to 100', () => {
      const grown = growColumnRatios([50, 50], 2, 4);
      assert.strictEqual(grown.length, 4);
      assert.ok(Math.abs(sum(grown) - 100) < 0.05);

      const shrunk = shrinkColumnRatios(grown, 4, 2);
      assert.strictEqual(shrunk.length, 2);
      assert.ok(Math.abs(sum(shrunk) - 100) < 0.05);
    });
  });

  void describe('presets', () => {
    void it('matches the current widths to a preset label', () => {
      assert.strictEqual(matchColumnPreset([50, 50], 2), 'Equal');
      assert.strictEqual(matchColumnPreset([50, 25, 25], 3), '50 / 25 / 25');
      assert.strictEqual(matchColumnPreset([40, 60], 2), null);
    });

    void it('offers width recipes per column count', () => {
      assert.ok(getColumnPresets(3).some((preset) => preset.label === '25 / 50 / 25'));
      assert.ok(getColumnPresets(5).every((preset) => preset.label === 'Equal'));
    });
  });

  void describe('rows', () => {
    void it('chunks a flat list into rows of the column count', () => {
      assert.deepStrictEqual(chunkIntoRows(['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'], 3), [
        ['a', 'b', 'c'],
        ['d', 'e', 'f'],
        ['g', 'h'],
      ]);
      assert.deepStrictEqual(chunkIntoRows([], 4), []);
    });

    void it('clamps the row count to the declared slot range', () => {
      assert.strictEqual(clampRowCount(0), MIN_ROW_COUNT);
      assert.strictEqual(clampRowCount(99), MAX_ROW_COUNT);
      assert.strictEqual(clampRowCount(undefined), DEFAULT_ROW_COUNT);
      assert.strictEqual(clampRowCount(3), 3);
      assert.strictEqual(clampRowCount(2.4), 2);
    });

    void it('reads declared row slots and ignores other props', () => {
      const rows = readRowSlots({ row1: ['a', 'b'], row2: ['c'], items: ['ignored'] });
      assert.deepStrictEqual(rows[0], ['a', 'b']);
      assert.deepStrictEqual(rows[1], ['c']);
      assert.deepStrictEqual(rows[2], []);
    });

    void it('counts a column across every row, including ragged rows', () => {
      const lengths = getRowLengths([['a', 'b', 'c'], ['d', 'e'], ['f']]);
      assert.deepStrictEqual(lengths, [3, 2, 1]);
      assert.strictEqual(countColumnItems(lengths, 0), 3);
      assert.strictEqual(countColumnItems(lengths, 1), 2);
      assert.strictEqual(countColumnItems(lengths, 2), 1);
      assert.strictEqual(countColumnItems(lengths, 3), 0);
      assert.strictEqual(countColumnItems([], 0), 0);
    });

    void it('removes and moves a cell inside each row', () => {
      const rows = [
        ['a', 'b', 'c'],
        ['d', 'e'],
      ];
      assert.deepStrictEqual(
        rows.map((row) => removeColumnFromRow(row, 1)),
        [['a', 'c'], ['d']]
      );
      assert.deepStrictEqual(
        rows.map((row) => moveColumnInRow(row, 0, 2)),
        [
          ['b', 'c', 'a'],
          ['e', 'd'],
        ]
      );
      assert.deepStrictEqual(
        rows.map((row) => moveColumnInRow(row, 5, 0)),
        rows
      );
    });

    void it('flattens the legacy fixed-slot layout row by row', () => {
      assert.deepStrictEqual(flattenLegacyColumnSlots([['a', 'd'], ['b', 'e'], ['c']], 3), [
        'a',
        'b',
        'c',
        'd',
        'e',
      ]);
      assert.deepStrictEqual(flattenLegacyColumnSlots([[], [], []], 3), []);
    });
  });

  void describe('stored props migration', () => {
    void it('leaves an already valid row block untouched', () => {
      assert.strictEqual(
        normalizeColumnsData({
          columnCount: 3,
          columnRatios: [50, 25, 25],
          rows: 2,
          row1: [{ type: 'Text' }],
          row2: [],
        }),
        null
      );
    });

    void it('chunks the previous single item slot into rows', () => {
      const patch = normalizeColumnsData({
        columnCount: 3,
        columnRatios: equalColumnRatios(3),
        items: ['a', 'b', 'c', 'd'],
      });

      assert.ok(patch);
      assert.strictEqual(patch.rows, 2);
      assert.deepStrictEqual(patch.row1, ['a', 'b', 'c']);
      assert.deepStrictEqual(patch.row2, ['d']);
      assert.strictEqual(patch.items, undefined);
    });

    void it('migrates col1…col5 into rows', () => {
      const patch = normalizeColumnsData({
        columnCount: 2,
        columnRatios: [50, 50],
        col1: [{ id: 'a' }, { id: 'c' }],
        col2: [{ id: 'b' }],
        stackAt: 'never',
      });

      assert.ok(patch);
      assert.deepStrictEqual(patch.row1, [{ id: 'a' }, { id: 'b' }]);
      assert.deepStrictEqual(patch.row2, [{ id: 'c' }]);
      assert.strictEqual(patch.rows, 2);
      assert.deepStrictEqual(patch.columnRatios, [50, 50]);
    });

    void it('adds the default row count and repairs invalid ratios', () => {
      const patch = normalizeColumnsData({ columnCount: 3, columnRatios: [50, 50] });

      assert.ok(patch);
      assert.strictEqual(patch.columnCount, 3);
      assert.strictEqual(patch.rows, DEFAULT_ROW_COUNT);
      assert.deepStrictEqual(patch.columnRatios, equalColumnRatios(3));
      assert.strictEqual(patch.row1, undefined);
    });

    void it('never shrinks rows below content that is still present', () => {
      const patch = normalizeColumnsData({
        columnCount: 2,
        columnRatios: [50, 50],
        rows: 1,
        row1: [{ id: 'a' }],
        row2: [{ id: 'b' }],
      });

      assert.ok(patch);
      assert.strictEqual(patch.rows, 2);
    });

    void it('migrates legacy columns inside rendered page data', () => {
      const migrated = migrateLegacyColumnsData({
        root: { props: {} },
        content: [
          {
            type: 'Columns',
            props: {
              id: 'columns-1',
              columnCount: 2,
              columnRatios: [50, 50],
              col1: [{ type: 'Text', props: { id: 'a' } }],
              col2: [{ type: 'Text', props: { id: 'b' } }],
              stackAt: 'never',
            },
          },
          { type: 'Text', props: { id: 'plain' } },
        ],
      });

      const columns = migrated.content[0]?.props as Record<string, unknown>;
      assert.deepStrictEqual(columns.row1, [
        { type: 'Text', props: { id: 'a' } },
        { type: 'Text', props: { id: 'b' } },
      ]);
      assert.strictEqual(columns.rows, 1);
      assert.ok(!('col1' in columns));
      assert.ok(!('stackAt' in columns));
      assert.deepStrictEqual(migrated.content[1], { type: 'Text', props: { id: 'plain' } });
    });
  });

  void describe('grid templates', () => {
    void it('emits minmax tracks so children cannot overflow their share', () => {
      assert.strictEqual(
        buildGridTemplateColumns([50, 25, 25]),
        'minmax(0, 50fr) minmax(0, 25fr) minmax(0, 25fr)'
      );
      assert.strictEqual(
        buildGridTemplateColumns([33.333, 66.667]),
        'minmax(0, 33.33fr) minmax(0, 66.67fr)'
      );
    });

    void it('steps down to a capped equal template', () => {
      assert.strictEqual(
        buildSteppedTemplate(5, COLUMNS_STEP_LG_MAX_TRACKS),
        'repeat(3, minmax(0, 1fr))'
      );
      assert.strictEqual(
        buildSteppedTemplate(5, COLUMNS_STEP_MD_MAX_TRACKS),
        'repeat(2, minmax(0, 1fr))'
      );
      assert.strictEqual(buildSteppedTemplate(2, 3), 'repeat(2, minmax(0, 1fr))');
    });

    void it('keeps authored ratios when the count already fits the cap', () => {
      const authored = buildGridTemplateColumns([50, 25, 25]);
      assert.strictEqual(buildStepTemplate(3, 3, authored), authored);
      assert.strictEqual(
        buildStepTemplate(5, 3, buildGridTemplateColumns(equalColumnRatios(5))),
        'repeat(3, minmax(0, 1fr))'
      );
    });

    void it('counts tracks in computed grid templates', () => {
      assert.strictEqual(countGridTracks('minmax(0px, 1fr) minmax(0px, 1fr)'), 2);
      assert.strictEqual(countGridTracks('repeat(3, minmax(0px, 1fr))'), 1);
      assert.strictEqual(countGridTracks('100px 200px 1fr'), 3);
    });
  });

  void describe('divider placement', () => {
    void it('centres a divider inside the gap', () => {
      assert.strictEqual(formatDividerCenterLeft(0.5, 0, 2, 16), 'calc((100% - 16px) * 0.5 + 8px)');
    });
  });
});
