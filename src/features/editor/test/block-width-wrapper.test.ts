import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BlockWidthWrapper } from '../components/BlockWidthWrapper.tsx';
import type { LayoutFieldProps } from '../types.ts';

type WrapperProps = {
  alignMode?: 'margins' | 'none';
  dragRef?: ((element: Element | null) => void) | null;
  layout?: Partial<LayoutFieldProps>;
  minWidthPx?: number;
  minHeightPx?: number;
};

function renderWrapper(props: WrapperProps): string {
  return renderToStaticMarkup(
    createElement(BlockWidthWrapper, {
      ...props,
      children: createElement('span', null, 'cell content'),
    })
  );
}

/**
 * A Box cell is a direct child of a slot dropzone, so its corners are the only
 * place its pinned controls can live. The wrapper therefore has to keep an
 * edit-time floor: a grow box would otherwise collapse to a 0 basis and leave no
 * room to click, drag or drop into.
 */
void describe('BlockWidthWrapper edit-time floor', () => {
  void it('applies the requested minimum width and height', () => {
    const markup = renderWrapper({ minWidthPx: 80, minHeightPx: 80 });

    assert.match(markup, /min-width:80px/);
    assert.match(markup, /min-height:80px/);
  });

  void it('beats the zero min-width that grow boxes carry', () => {
    const markup = renderWrapper({
      layout: { grow: true },
      minWidthPx: 80,
    });

    assert.match(markup, /min-width:80px/);
    assert.doesNotMatch(markup, /min-width:0/);
  });

  void it('never shrinks a height the user set themselves', () => {
    const markup = renderWrapper({
      layout: { minHeightPx: 200 },
      minHeightPx: 80,
    });

    assert.match(markup, /min-height:200px/);
  });

  void it('leaves the footprint alone when no floor is given', () => {
    const markup = renderWrapper({});

    assert.doesNotMatch(markup, /min-width:/);
    assert.doesNotMatch(markup, /min-height:/);
  });
});
