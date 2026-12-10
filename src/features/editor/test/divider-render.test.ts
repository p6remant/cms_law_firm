import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_DIVIDER_THICKNESS_PX,
  MIN_DIVIDER_THICKNESS_PX,
  clampDividerThickness,
  normalizeDividerStyle,
  resolveDividerStyle,
} from '../utils/divider-utils.ts';
import { isVerticallyLockedBlockType } from '../utils/resize-aspect-utils.ts';

void describe('divider style', () => {
  void it('inherits the theme colour when none is set', () => {
    const style = resolveDividerStyle({ style: 'solid', thicknessPx: 1, color: '' });

    assert.equal(style.borderTopColor, 'currentColor');
    assert.equal(style.borderTopWidth, '1px');
    assert.equal(style.borderTopStyle, 'solid');
    // The browser's default hr border must not leak through.
    assert.equal(style.borderWidth, 0);
    // No spacing set means no margin at all.
    assert.equal(style.marginTop, '0px');
    assert.equal(style.marginBottom, '0px');
  });

  void it('applies the space above and below the rule', () => {
    const style = resolveDividerStyle({
      style: 'solid',
      thicknessPx: 1,
      color: '',
      spaceAbovePx: 24,
      spaceBelowPx: 999,
    });

    assert.equal(style.marginTop, '24px');
    assert.equal(style.marginBottom, '120px');
  });

  void it('keeps an explicit colour and trims it', () => {
    const style = resolveDividerStyle({ style: 'dashed', thicknessPx: 3, color: '  #64748b ' });

    assert.equal(style.borderTopColor, '#64748b');
    assert.equal(style.borderTopWidth, '3px');
    assert.equal(style.borderTopStyle, 'dashed');
  });

  void it('clamps the thickness into 1-8px', () => {
    assert.equal(clampDividerThickness(0), MIN_DIVIDER_THICKNESS_PX);
    assert.equal(clampDividerThickness(-5), MIN_DIVIDER_THICKNESS_PX);
    assert.equal(clampDividerThickness(3), 3);
    assert.equal(clampDividerThickness(99), MAX_DIVIDER_THICKNESS_PX);
    assert.equal(clampDividerThickness('nope'), MIN_DIVIDER_THICKNESS_PX);
  });

  void it('falls back to a solid stroke for unknown styles', () => {
    assert.equal(normalizeDividerStyle('wavy'), 'solid');
    assert.equal(normalizeDividerStyle('double'), 'double');
  });
});

void describe('divider resize lock', () => {
  void it('is never vertically resizable', () => {
    assert.equal(isVerticallyLockedBlockType('DividerBlock'), true);
  });

  void it('leaves other layout blocks vertically resizable', () => {
    assert.equal(isVerticallyLockedBlockType('SectionBlock'), false);
    assert.equal(isVerticallyLockedBlockType('ImageBoxBlock'), false);
  });
});
