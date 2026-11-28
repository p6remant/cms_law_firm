import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LayoutFieldProps, TextAlign } from '../types.ts';
import {
  DEFAULT_BLOCK_ALIGNMENT,
  DEFAULT_BLOCK_WIDTH_PERCENT,
  MAX_BLOCK_WIDTH_PERCENT,
  MIN_BLOCK_WIDTH_PERCENT,
  calculateResizedWidthPercent,
  clampWidthPercent,
  resolveBlockAlignment,
  resolveBlockWidthStyle,
} from '../utils/layout-utils.ts';

void describe('layout-utils', () => {
  void describe('constants', () => {
    void it('defines expected percentage bounds and default values', () => {
      assert.strictEqual(MIN_BLOCK_WIDTH_PERCENT, 10);
      assert.strictEqual(MAX_BLOCK_WIDTH_PERCENT, 100);
      assert.strictEqual(DEFAULT_BLOCK_WIDTH_PERCENT, 100);
      assert.strictEqual(DEFAULT_BLOCK_ALIGNMENT, 'center');
    });
  });

  void describe('clampWidthPercent', () => {
    void it('preserves valid in-range integer percentages', () => {
      assert.strictEqual(clampWidthPercent(10), 10);
      assert.strictEqual(clampWidthPercent(25), 25);
      assert.strictEqual(clampWidthPercent(50), 50);
      assert.strictEqual(clampWidthPercent(100), 100);
    });

    void it('rounds decimal values to nearest integer', () => {
      assert.strictEqual(clampWidthPercent(33.4), 33);
      assert.strictEqual(clampWidthPercent(33.5), 34);
      assert.strictEqual(clampWidthPercent(99.6), 100);
      assert.strictEqual(clampWidthPercent(9.6), 10);
    });

    void it('clamps negative and below-minimum numbers to 10', () => {
      assert.strictEqual(clampWidthPercent(-100), 10);
      assert.strictEqual(clampWidthPercent(-1), 10);
      assert.strictEqual(clampWidthPercent(0), 10);
      assert.strictEqual(clampWidthPercent(9), 10);
    });

    void it('clamps numbers above maximum to 100', () => {
      assert.strictEqual(clampWidthPercent(101), 100);
      assert.strictEqual(clampWidthPercent(250), 100);
    });

    void it('defaults non-finite and non-numeric values to 100', () => {
      assert.strictEqual(clampWidthPercent(Number.NaN), 100);
      assert.strictEqual(clampWidthPercent(Number.POSITIVE_INFINITY), 100);
      assert.strictEqual(clampWidthPercent(Number.NEGATIVE_INFINITY), 100);
      assert.strictEqual(clampWidthPercent(undefined), 100);
      assert.strictEqual(clampWidthPercent(null), 100);
      assert.strictEqual(clampWidthPercent(''), 100);
      assert.strictEqual(clampWidthPercent('   '), 100);
      assert.strictEqual(clampWidthPercent('abc'), 100);
      assert.strictEqual(clampWidthPercent(true), 100);
      assert.strictEqual(clampWidthPercent(false), 100);
      assert.strictEqual(clampWidthPercent({}), 100);
      assert.strictEqual(clampWidthPercent([]), 100);
    });

    void it('parses, rounds, and clamps numeric strings', () => {
      assert.strictEqual(clampWidthPercent('65'), 65);
      assert.strictEqual(clampWidthPercent(' 42.6 '), 43);
      assert.strictEqual(clampWidthPercent('-5'), 10);
      assert.strictEqual(clampWidthPercent('140'), 100);
    });
  });

  void describe('resolveBlockAlignment', () => {
    void it('preserves valid alignment strings', () => {
      assert.strictEqual(resolveBlockAlignment('left'), 'left');
      assert.strictEqual(resolveBlockAlignment('center'), 'center');
      assert.strictEqual(resolveBlockAlignment('right'), 'right');
    });

    void it('defaults invalid or missing alignment values to center', () => {
      assert.strictEqual(resolveBlockAlignment(undefined), 'center');
      assert.strictEqual(resolveBlockAlignment(null), 'center');
      assert.strictEqual(resolveBlockAlignment(''), 'center');
      assert.strictEqual(resolveBlockAlignment('justify'), 'center');
      assert.strictEqual(resolveBlockAlignment(123), 'center');
      assert.strictEqual(resolveBlockAlignment({}), 'center');
    });
  });

  void describe('resolveBlockWidthStyle', () => {
    void it('defaults undefined or empty layout to 100% centered without margin overrides', () => {
      const emptyLayout: Partial<LayoutFieldProps> = {};
      const expected = {
        widthPercent: 100,
        align: 'center' as const,
        isResized: false,
        style: { width: '100%' },
      };

      assert.deepStrictEqual(resolveBlockWidthStyle(undefined), expected);
      assert.deepStrictEqual(resolveBlockWidthStyle(emptyLayout), expected);
    });

    void it('keeps isResized false and omits margin overrides at 100% width even with left alignment', () => {
      assert.deepStrictEqual(resolveBlockWidthStyle({ widthPercent: 100, align: 'left' }), {
        widthPercent: 100,
        align: 'left',
        isResized: false,
        style: { width: '100%' },
      });

      assert.deepStrictEqual(resolveBlockWidthStyle({ widthPercent: 150, align: 'left' }), {
        widthPercent: 100,
        align: 'left',
        isResized: false,
        style: { width: '100%' },
      });
    });

    void it('resolves width and horizontal margin styles for resized widths', () => {
      assert.deepStrictEqual(resolveBlockWidthStyle({ widthPercent: 60, align: 'left' }), {
        widthPercent: 60,
        align: 'left',
        isResized: true,
        style: { width: '60%', marginLeft: 0, marginRight: 'auto' },
      });

      assert.deepStrictEqual(resolveBlockWidthStyle({ widthPercent: 60, align: 'center' }), {
        widthPercent: 60,
        align: 'center',
        isResized: true,
        style: { width: '60%', marginLeft: 'auto', marginRight: 'auto' },
      });

      assert.deepStrictEqual(resolveBlockWidthStyle({ widthPercent: 60, align: 'right' }), {
        widthPercent: 60,
        align: 'right',
        isResized: true,
        style: { width: '60%', marginLeft: 'auto', marginRight: 0 },
      });
    });

    void it('safely normalizes invalid runtime layout props', () => {
      assert.deepStrictEqual(
        resolveBlockWidthStyle({
          widthPercent: 4,
          align: 'justify' as unknown as TextAlign,
        }),
        {
          widthPercent: 10,
          align: 'center',
          isResized: true,
          style: { width: '10%', marginLeft: 'auto', marginRight: 'auto' },
        }
      );

      assert.deepStrictEqual(
        resolveBlockWidthStyle({
          widthPercent: Number.NaN,
          align: 'right',
        }),
        {
          widthPercent: 100,
          align: 'right',
          isResized: false,
          style: { width: '100%' },
        }
      );
    });
  });

  void describe('calculateResizedWidthPercent', () => {
    void it('widens on positive deltaX for right edge and narrows on negative deltaX', () => {
      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: 100,
          containerWidth: 1000,
          edge: 'right',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: -100,
          containerWidth: 1000,
          edge: 'right',
        }),
        40
      );
    });

    void it('widens on negative deltaX for left edge and narrows on positive deltaX', () => {
      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: -100,
          containerWidth: 1000,
          edge: 'left',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: 100,
          containerWidth: 1000,
          edge: 'left',
        }),
        40
      );
    });

    void it('clamps resized percentage between 10 and 100 for both edges', () => {
      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 20,
          deltaX: -500,
          containerWidth: 1000,
          edge: 'right',
        }),
        10
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 80,
          deltaX: 500,
          containerWidth: 1000,
          edge: 'right',
        }),
        100
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 20,
          deltaX: 500,
          containerWidth: 1000,
          edge: 'left',
        }),
        10
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 80,
          deltaX: -500,
          containerWidth: 1000,
          edge: 'left',
        }),
        100
      );
    });

    void it('rounds fractional percentage deltas to nearest integer', () => {
      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: 33.4,
          containerWidth: 1000,
          edge: 'right',
        }),
        53
      );
    });

    void it('handles invalid containerWidth, deltaX, and startWidthPercent safely without NaN or Infinity', () => {
      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 60,
          deltaX: 100,
          containerWidth: 0,
          edge: 'right',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 60,
          deltaX: 100,
          containerWidth: -400,
          edge: 'left',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 60,
          deltaX: 100,
          containerWidth: Number.NaN,
          edge: 'right',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 60,
          deltaX: 100,
          containerWidth: Number.POSITIVE_INFINITY,
          edge: 'right',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 60,
          deltaX: Number.NaN,
          containerWidth: 1000,
          edge: 'right',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 60,
          deltaX: Number.NEGATIVE_INFINITY,
          containerWidth: 1000,
          edge: 'left',
        }),
        60
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: Number.NaN,
          deltaX: -200,
          containerWidth: 1000,
          edge: 'right',
        }),
        80
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: -20,
          deltaX: 100,
          containerWidth: 1000,
          edge: 'right',
        }),
        20
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 150,
          deltaX: 100,
          containerWidth: 1000,
          edge: 'left',
        }),
        90
      );
    });
  });
});
