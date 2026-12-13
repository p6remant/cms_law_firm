import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { type CSSProperties, createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { GridBlock } from '@/editor-kit/blocks/grid/GridBlock';
import { RowBlock } from '@/editor-kit/blocks/row/RowBlock';
import { ColumnGroupBlock } from '@/editor-kit/blocks/column-group/ColumnGroupBlock';
import { ColumnBlock } from '@/editor-kit/blocks/column/ColumnBlock';
import { resolveResponsiveVisibilityClass } from '@/features/editor/utils/responsive-utils';

const currentDir = dirname(fileURLToPath(import.meta.url));
const readCms = (path: string) => readFileSync(resolve(currentDir, '../../../../', path), 'utf8');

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

void describe('responsive layout blocks', () => {
  void it('GridBlock emits responsive grid classes and CSS custom properties in public mode', () => {
    const markup = renderToStaticMarkup(
      createElement(GridBlock, {
        id: 'grid-resp-1',
        puck: publicPuck,
        items: TestSlot as never,
        columns: 4,
        gap: 16,
        layout,
        responsive: {
          tablet: { columns: 2, gap: 12 },
          mobile: { columns: 1, hidden: true },
        },
      })
    );

    assert.match(markup, /cms-grid-responsive/);
    assert.match(markup, /cms-hide-mobile/);
    assert.match(markup, /repeat\(4, minmax\(0, 1fr\)\)/);
    assert.match(markup, /--cms-grid-cols-tablet:repeat\(2, minmax\(0, 1fr\)\)/);
    assert.match(markup, /--cms-gap-tablet:12px/);
    assert.match(markup, /--cms-grid-cols-mobile:repeat\(1, minmax\(0, 1fr\)\)/);
  });

  void it('GridBlock in editor mode (isEditing: true) does not emit cms-hide-mobile', () => {
    assert.equal(
      resolveResponsiveVisibilityClass({ mobile: { columns: 1, hidden: true } }, true),
      ''
    );

    const gridSource = readCms('src/editor-kit/blocks/grid/GridBlock.tsx');
    const editorStart = gridSource.indexOf('function GridBlockEditor');
    assert.notEqual(editorStart, -1);
    const editorBody = gridSource.slice(editorStart);
    assert.doesNotMatch(editorBody, /resolveResponsiveVisibilityClass/);
    assert.doesNotMatch(editorBody, /cms-hide-mobile/);
  });

  void it('RowBlock emits responsive flex classes and CSS custom properties', () => {
    const markup = renderToStaticMarkup(
      createElement(RowBlock, {
        id: 'row-resp-1',
        puck: publicPuck,
        items: TestSlot as never,
        direction: 'row',
        justify: 'start',
        alignItems: 'stretch',
        gap: 16,
        layout,
        responsive: {
          mobile: { direction: 'column', gap: 8, justify: 'center' },
        },
      })
    );

    assert.match(markup, /cms-flex-responsive/);
    assert.match(markup, /--cms-flex-dir-mobile:column/);
    assert.match(markup, /--cms-gap-mobile:8px/);
    assert.match(markup, /--cms-justify-mobile:center/);
  });

  void it('ColumnGroupBlock emits responsive flex classes and CSS custom properties', () => {
    const markup = renderToStaticMarkup(
      createElement(ColumnGroupBlock, {
        id: 'col-group-resp-1',
        puck: publicPuck,
        items: TestSlot as never,
        direction: 'row',
        justify: 'start',
        alignItems: 'stretch',
        gap: 16,
        layout,
        responsive: {
          tablet: { direction: 'column', gap: 16 },
        },
      })
    );

    assert.match(markup, /cms-flex-responsive/);
    assert.match(markup, /--cms-flex-dir-tablet:column/);
    assert.match(markup, /--cms-gap-tablet:16px/);
  });

  void it('ColumnBlock emits responsive box classes and width CSS custom properties', () => {
    const markup = renderToStaticMarkup(
      createElement(ColumnBlock, {
        id: 'col-resp-1',
        puck: publicPuck,
        items: TestSlot as never,
        gap: 0,
        horizontalAlign: 'stretch',
        verticalAlign: 'start',
        layout,
        responsive: {
          tablet: { widthPercent: 50 },
          mobile: { widthPercent: 100 },
        },
      })
    );

    assert.match(markup, /cms-box-responsive/);
    assert.match(markup, /--cms-width-tablet:50%/);
    assert.match(markup, /--cms-width-mobile:100%/);
  });

  void it('puckConfig defines responsive field on GridBlock, ColumnGroupBlock, ColumnBlock, and Flex', () => {
    const blockComponentsSource = readCms('src/features/editor/config/block-components.tsx');
    const puckConfigSource = readCms('src/features/editor/config/puck-config.tsx');

    assert.match(
      blockComponentsSource,
      /GridBlock:\s*\{[\s\S]*?responsive:\s*createResponsiveField\(\{\s*hide:\s*true,\s*columns:\s*true,\s*gap:\s*true\s*\}\)/
    );
    assert.match(
      blockComponentsSource,
      /ColumnBlock:\s*\{[\s\S]*?responsive:\s*createResponsiveField\(\{\s*hide:\s*true,\s*widthPercent:\s*true,\s*gap:\s*true\s*\}\)/
    );
    assert.match(
      blockComponentsSource,
      /ColumnGroupBlock:\s*\{[\s\S]*?responsive:\s*createResponsiveField\(\{\s*hide:\s*true,\s*direction:\s*true,\s*justify:\s*true,\s*gap:\s*true\s*\}\)/
    );
    assert.match(
      puckConfigSource,
      /Flex:\s*\{[\s\S]*?responsive:\s*createResponsiveField\(\{\s*hide:\s*true,\s*direction:\s*true,\s*justify:\s*true,\s*gap:\s*true\s*\}\)/
    );
  });
});
