import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { ColumnsBlockToolbar } from '../components/ColumnsBlockToolbar.tsx';

function renderToolbar(overrides: Partial<Parameters<typeof ColumnsBlockToolbar>[0]> = {}) {
  return renderToStaticMarkup(
    createElement(ColumnsBlockToolbar, {
      columnCount: 3,
      ratios: [33.33, 33.33, 33.34],
      gap: 16,
      columnItemCounts: [2, 2, 1],
      onAddColumn: () => undefined,
      onRemoveLastColumn: () => undefined,
      onMoveColumn: () => undefined,
      onRemoveColumn: () => undefined,
      onSelectPreset: () => undefined,
      onGapChange: () => undefined,
      ...overrides,
    })
  );
}

void describe('columns block toolbar', () => {
  void it('offers add-at-end and remove-last around the current count', () => {
    const markup = renderToolbar();

    assert.match(markup, /aria-label="Add a column at the end"/);
    assert.match(markup, /aria-label="Remove the last column"/);
    assert.match(markup, />3</);
  });

  void it('disables adding at five columns and removing at one', () => {
    const atMax = renderToolbar({ columnCount: 5, ratios: [20, 20, 20, 20, 20] });
    assert.match(
      atMax,
      /<button[^>]*aria-label="Add a column at the end"[^>]*disabled=""|<button[^>]*disabled=""[^>]*aria-label="Add a column at the end"/
    );
    assert.doesNotMatch(atMax, /<button[^>]*aria-label="Remove the last column"[^>]*disabled=""/);

    const atMin = renderToolbar({ columnCount: 1, ratios: [100] });
    assert.doesNotMatch(atMin, /<button[^>]*aria-label="Add a column at the end"[^>]*disabled=""/);
    assert.match(
      atMin,
      /<button[^>]*disabled=""[^>]*aria-label="Remove the last column"|<button[^>]*aria-label="Remove the last column"[^>]*disabled=""/
    );
  });

  void it('keeps width presets and the gap control', () => {
    const markup = renderToolbar();

    assert.match(markup, /aria-label="Column widths"/);
    assert.match(markup, /50 \/ 25 \/ 25/);
    assert.match(markup, /aria-label="Gap between columns in pixels"/);
  });

  void it('offers a column list fallback for narrow layouts', () => {
    assert.match(renderToolbar(), /aria-label="Column list"/);
  });

  void it('no longer adds or removes row bands', () => {
    const markup = renderToolbar();

    assert.doesNotMatch(markup, /aria-label="Add a row at the end"/);
    assert.doesNotMatch(markup, /aria-label="Remove the last row"/);
    assert.doesNotMatch(markup, />Rows</);
    assert.doesNotMatch(markup, /aria-label="Add cards to the grid"/);
    assert.doesNotMatch(markup, /Number of cards to add/);
  });

  void it('no longer exposes the stack breakpoint or a swap control', () => {
    const markup = renderToolbar();

    assert.doesNotMatch(markup, /Stack columns at this width/);
    assert.doesNotMatch(markup, /Swap the two columns/);
    assert.doesNotMatch(markup, /Reset column widths/);
  });
});
