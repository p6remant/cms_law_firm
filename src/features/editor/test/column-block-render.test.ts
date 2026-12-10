import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { type CSSProperties, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { ColumnBlock } from '../components/blocks/ColumnBlock.tsx';

function TestSlot({ className, style }: { className?: string; style?: CSSProperties }) {
  return createElement('div', { className, style, 'data-test-slot': 'column' });
}

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

void describe('ColumnBlock public rendering', () => {
  void it('renders a vertical slot with gap and alignment', () => {
    const markup = renderToStaticMarkup(
      createElement(ColumnBlock, {
        id: 'column-1',
        puck: publicPuck,
        items: TestSlot as never,
        gap: 24,
        horizontalAlign: 'center',
        verticalAlign: 'center',
        layout: {
          padding: '0px',
          paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
        },
      })
    );

    assert.match(markup, /data-test-slot="column"/);
    assert.match(markup, /flex w-full min-w-0 flex-col items-center/);
    assert.match(markup, /gap:24px/);
  });

  void it('renders safely when the slot is empty', () => {
    const markup = renderToStaticMarkup(
      createElement(ColumnBlock, {
        id: 'column-1',
        puck: publicPuck,
        items: undefined as never,
        gap: 0,
        horizontalAlign: 'stretch',
        verticalAlign: 'stretch',
        layout: { padding: '0px' },
      })
    );

    assert.doesNotMatch(markup, /data-test-slot/);
  });

  void it('marks the cell frame so a stored height can centre its content', () => {
    const markup = renderToStaticMarkup(
      createElement(ColumnBlock, {
        id: 'column-1',
        puck: publicPuck,
        items: TestSlot as never,
        gap: 0,
        horizontalAlign: 'start',
        verticalAlign: 'center',
        layout: {
          padding: '0px',
          paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
          minHeightPx: 80,
        },
      })
    );

    // Without the frame hook the slot keeps its natural height, so the cell's
    // vertical alignment has nothing to distribute and content sticks to the top.
    assert.match(markup, /class="[^"]*cms-cell-frame[^"]*"/);
    assert.match(markup, /min-height:80px/);
  });

  void it('clamps invalid gap and alignment values', () => {
    const markup = renderToStaticMarkup(
      createElement(ColumnBlock, {
        id: 'column-1',
        puck: publicPuck,
        items: TestSlot as never,
        gap: Number.NaN,
        horizontalAlign: 'baseline' as never,
        verticalAlign: 'baseline' as never,
        layout: { padding: '0px' },
      })
    );

    assert.match(markup, /gap:0px/);
    assert.match(markup, /items-stretch/);
  });
});
