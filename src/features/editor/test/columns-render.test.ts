import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { type CSSProperties, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { ColumnsBlock } from '../components/ColumnsBlock.tsx';

function TestSlot({ className, style }: { className?: string; style?: CSSProperties }) {
  return createElement('div', { className, style });
}

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: ({ className, style }: { className?: string; style?: CSSProperties }) =>
    createElement('div', { className, style }),
} as unknown as PuckContext;

function renderColumns(overrides: Partial<Parameters<typeof ColumnsBlock>[0]> = {}): string {
  return renderToStaticMarkup(
    createElement(ColumnsBlock, {
      id: 'columns-1',
      puck: publicPuck,
      columnCount: 3,
      columnRatios: [50, 25, 25],
      gap: 16,
      alignItems: 'stretch',
      rows: 1,
      row1: TestSlot as never,
      ...overrides,
    })
  );
}

void describe('columns rendering', () => {
  void it('renders a ratio grid with minmax tracks and no editor chrome', () => {
    const markup = renderColumns();

    assert.match(markup, /class="puck-columns-rows"/);
    assert.match(markup, /class="puck-columns-grid"/);
    assert.match(
      markup,
      /--puck-columns-template:minmax\(0, 50fr\) minmax\(0, 25fr\) minmax\(0, 25fr\)/
    );
    assert.doesNotMatch(markup, /puck-columns-header/);
    assert.doesNotMatch(markup, /Reorder column/);
  });

  void it('renders one band per row, all sharing the same tracks', () => {
    const markup = renderColumns({
      rows: 3,
      row1: TestSlot as never,
      row2: TestSlot as never,
      row3: TestSlot as never,
    });

    const bands = markup.match(/class="puck-columns-grid"/g) ?? [];
    assert.strictEqual(bands.length, 3);
    assert.match(markup, /--puck-columns-gap:16px/);
  });

  void it('skips row bands that have no slot yet', () => {
    const markup = renderColumns({ rows: 2, row1: TestSlot as never });

    const bands = markup.match(/class="puck-columns-grid"/g) ?? [];
    assert.strictEqual(bands.length, 1);
  });

  void it('clamps an out-of-range row count', () => {
    const markup = renderColumns({
      rows: 99,
      row1: TestSlot as never,
      row2: TestSlot as never,
    });

    const bands = markup.match(/class="puck-columns-grid"/g) ?? [];
    assert.strictEqual(bands.length, 2);
  });
});
