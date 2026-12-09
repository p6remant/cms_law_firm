import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { type CSSProperties, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { RowBlock } from '@/editor-kit/blocks/row/RowBlock';
import { ColumnGroupBlock } from '@/editor-kit/blocks/column-group/ColumnGroupBlock';
import { GridBlock } from '@/editor-kit/blocks/grid/GridBlock';
import { NavLinksBlock } from '@/editor-kit/blocks/nav-links/NavLinksBlock';
import { AccordionBlock } from '@/editor-kit/blocks/accordion/AccordionBlock';

function TestSlot({ className, style }: { className?: string; style?: CSSProperties }) {
  return createElement('div', { className, style, 'data-test-slot': 'true' });
}

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

const layout = { padding: '0px' as const };

void describe('editor-kit container rendering', () => {
  void it('renders Row with the requested justification', () => {
    const markup = renderToStaticMarkup(
      createElement(RowBlock, {
        id: 'row-1',
        puck: publicPuck,
        items: TestSlot as never,
        direction: 'row',
        justify: 'between',
        alignItems: 'center',
        gap: 16,
        layout,
      })
    );

    assert.match(markup, /data-test-slot="true"/);
    assert.match(markup, /justify-between/);
    assert.match(markup, /items-center/);
  });

  void it('renders a Column collection as a wrapping flex container', () => {
    const markup = renderToStaticMarkup(
      createElement(ColumnGroupBlock, {
        id: 'column-1',
        puck: publicPuck,
        items: TestSlot as never,
        direction: 'row',
        justify: 'between',
        alignItems: 'center',
        gap: 24,
        layout,
      })
    );

    assert.match(markup, /data-test-slot="true"/);
    assert.match(markup, /flex-wrap/);
    assert.match(markup, /justify-between/);
    assert.match(markup, /gap:24px/);
  });

  void it('renders Grid with the requested track count', () => {
    const markup = renderToStaticMarkup(
      createElement(GridBlock, {
        id: 'grid-1',
        puck: publicPuck,
        items: TestSlot as never,
        columns: 4,
        gap: 12,
        layout,
      })
    );

    assert.match(markup, /repeat\(4, minmax\(0, 1fr\)\)/);
    assert.match(markup, /gap:12px/);
  });
});

void describe('nav links and accordion rendering', () => {
  void it('renders nav links as anchors', () => {
    const markup = renderToStaticMarkup(
      createElement(NavLinksBlock, {
        id: 'nav-links-1',
        puck: publicPuck,
        items: [
          { label: 'Home', href: '#home' },
          { label: 'About', href: '#about' },
        ],
        direction: 'row',
        gap: 24,
        align: 'start',
        wrap: true,
        size: 'base',
        layout,
      })
    );

    assert.match(markup, /href="#home"/);
    assert.match(markup, />Home</);
    assert.match(markup, /href="#about"/);
  });

  void it('renders the default open accordion item', () => {
    const markup = renderToStaticMarkup(
      createElement(AccordionBlock, {
        id: 'accordion-1',
        puck: publicPuck,
        items: [
          { label: 'First question', description: 'First answer' },
          { label: 'Second question', description: 'Second answer' },
        ],
        allowMultipleOpen: false,
        expandIcon: 'chevron',
        defaultOpenIndex: 0,
        layout,
      })
    );

    assert.match(markup, /First question/);
    assert.match(markup, /First answer/);
    assert.doesNotMatch(markup, /Second answer/);
  });
});
