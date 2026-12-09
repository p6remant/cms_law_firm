import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  BOX_EQUAL_VALUE,
  BOX_FIT_VALUE,
  resolveColumnWidthMode,
  resolveWidthValue,
  sharedWidthPercent,
  withCustomBoxWidth,
  withEqualBoxWidth,
} from '@/editor-kit/blocks/column/box-width';

void describe('box width select', () => {
  void it('reports equal when the layout grows to share the row', () => {
    assert.equal(resolveWidthValue({ grow: true }), BOX_EQUAL_VALUE);
  });

  void it('reports fit when the layout hugs content', () => {
    assert.equal(resolveWidthValue({ fitContent: true, widthPercent: 50 }), BOX_FIT_VALUE);
  });

  void it('defaults to 100% when the layout has no width', () => {
    assert.equal(resolveWidthValue(undefined), '100');
    assert.equal(resolveWidthValue({}), '100');
  });

  void it('reports the preset percentages', () => {
    for (const width of [100, 75, 50, 33, 25]) {
      assert.equal(resolveWidthValue({ widthPercent: width }), String(width));
    }
  });

  void it('keeps a custom dragged width as its own option', () => {
    assert.equal(resolveWidthValue({ widthPercent: 42 }), '42');
  });

  void it('clamps out-of-range values to the supported width', () => {
    assert.equal(resolveWidthValue({ widthPercent: 4 }), '10');
    assert.equal(resolveWidthValue({ widthPercent: 240 }), '100');
  });
});

void describe('column width distribution', () => {
  void it('reads Equal only when every box grows', () => {
    assert.equal(resolveColumnWidthMode([{ grow: true }, { grow: true }]), 'equal');
    assert.equal(resolveColumnWidthMode([{ grow: true }, { widthPercent: 50 }]), 'custom');
    assert.equal(resolveColumnWidthMode([{ fitContent: true }]), 'custom');
  });

  void it('defaults an empty collection to Equal', () => {
    assert.equal(resolveColumnWidthMode([]), 'equal');
  });

  void it('splits 100% across the boxes without overflowing', () => {
    assert.equal(sharedWidthPercent(1), 100);
    assert.equal(sharedWidthPercent(2), 50);
    assert.equal(sharedWidthPercent(3), 33);
    assert.equal(sharedWidthPercent(4), 25);
    assert.ok(sharedWidthPercent(7) * 7 <= 100);
  });

  void it('switches a box to an equal share and clears its own width', () => {
    const next = withEqualBoxWidth({ widthPercent: 25, fitContent: false });
    assert.equal(next.grow, true);
    assert.equal(next.fitContent, false);
    assert.equal(next.marginLeftPercent, undefined);
  });

  void it('switches a box to a custom width and stops growing', () => {
    const next = withCustomBoxWidth({ grow: true, fitContent: true }, 33);
    assert.equal(next.grow, false);
    assert.equal(next.fitContent, false);
    assert.equal(next.widthPercent, 33);
  });
});
