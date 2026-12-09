import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ColumnGroupToolbar } from '@/editor-kit/blocks/column-group/ColumnGroupToolbar';

function renderToolbar(widthMode: 'equal' | 'custom' = 'equal'): string {
  return renderToStaticMarkup(
    createElement(ColumnGroupToolbar, {
      widthMode,
      onAddCell: () => undefined,
      onWidthModeChange: () => undefined,
    })
  );
}

void describe('column group toolbar', () => {
  void it('offers a single add control that appends a cell', () => {
    const markup = renderToolbar();

    assert.match(markup, />Add cell</);
    assert.equal((markup.match(/Add cell/g) ?? []).length, 1);
    assert.doesNotMatch(markup, /Add at (start|end)/);
    assert.doesNotMatch(markup, /Add a box at the start/);
  });

  void it('keeps the width distribution control with equal selected by default', () => {
    const markup = renderToolbar('equal');

    assert.match(markup, /aria-label="Cell width distribution"/);
    assert.match(markup, /<option value="equal"[^>]*>Equal<\/option>/);
    assert.match(markup, /<option value="custom">Custom<\/option>/);
    assert.match(markup, /<option value="equal" selected="">/);
  });
});
