import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LayoutFieldProps, SpacingValue, TextAlign } from '../types.ts';
import {
  DEFAULT_BLOCK_ALIGNMENT,
  DEFAULT_BLOCK_WIDTH_PERCENT,
  MAX_BLOCK_WIDTH_PERCENT,
  MIN_BLOCK_WIDTH_PERCENT,
  calculateResizedWidthPercent,
  clampWidthPercent,
  resolveBlockAlignment,
  resolveBlockLayoutStyle,
  resolveBlockWidthStyle,
  resolveLayoutProps,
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

  void describe('resolveLayoutProps', () => {
    void it('omits widthPercent and align when neither layout nor fallbackLayout specifies them', () => {
      const fallback: LayoutFieldProps = { padding: '64px' };

      assert.deepStrictEqual(resolveLayoutProps(undefined, fallback), { padding: '64px' });
      assert.deepStrictEqual(resolveLayoutProps({}, fallback), { padding: '64px' });
    });

    void it('preserves explicit valid padding, widthPercent, and align', () => {
      const fallback: LayoutFieldProps = { padding: '64px', widthPercent: 100, align: 'center' };

      assert.deepStrictEqual(
        resolveLayoutProps({ padding: '32px', widthPercent: 75, align: 'left' }, fallback),
        {
          padding: '32px',
          widthPercent: 75,
          align: 'left',
        }
      );
    });

    void it('falls back blank or undefined padding to fallbackLayout.padding', () => {
      const fallback: LayoutFieldProps = { padding: '48px' };

      assert.deepStrictEqual(
        resolveLayoutProps({ padding: '' as unknown as SpacingValue }, fallback),
        { padding: '48px' }
      );
      assert.deepStrictEqual(
        resolveLayoutProps({ padding: '   ' as unknown as SpacingValue }, fallback),
        { padding: '48px' }
      );
      assert.deepStrictEqual(resolveLayoutProps({ widthPercent: 80 }, fallback), {
        padding: '48px',
        widthPercent: 80,
      });
    });

    void it('clamps and normalizes invalid runtime widthPercent and align values', () => {
      const fallback: LayoutFieldProps = { padding: '64px' };

      assert.deepStrictEqual(
        resolveLayoutProps(
          {
            widthPercent: 150,
            align: 'justify' as unknown as TextAlign,
          },
          fallback
        ),
        {
          padding: '64px',
          widthPercent: 100,
          align: 'center',
        }
      );

      assert.deepStrictEqual(resolveLayoutProps({ widthPercent: 4 }, fallback), {
        padding: '64px',
        widthPercent: 10,
      });

      assert.deepStrictEqual(resolveLayoutProps({ widthPercent: Number.NaN }, fallback), {
        padding: '64px',
        widthPercent: 100,
      });
    });

    void it('inherits widthPercent and align from fallbackLayout when defined', () => {
      const fallback: LayoutFieldProps = {
        padding: '24px',
        widthPercent: 100,
        align: 'center',
      };

      assert.deepStrictEqual(resolveLayoutProps(undefined, fallback), {
        padding: '24px',
        widthPercent: 100,
        align: 'center',
      });

      assert.deepStrictEqual(resolveLayoutProps({ padding: '16px' }, fallback), {
        padding: '16px',
        widthPercent: 100,
        align: 'center',
      });
    });
  });

  void describe('resolveBlockLayoutStyle', () => {
    void it('defaults undefined layout to 0px vertical padding and 100% width', () => {
      assert.deepStrictEqual(resolveBlockLayoutStyle(undefined), {
        paddingTop: '0px',
        paddingBottom: '0px',
        width: '100%',
      });

      assert.deepStrictEqual(
        resolveBlockLayoutStyle({ padding: '   ' as unknown as SpacingValue }),
        {
          paddingTop: '0px',
          paddingBottom: '0px',
          width: '100%',
        }
      );
    });

    void it('applies paddingTop, paddingBottom, and 100% width without margin overrides at widthPercent 100', () => {
      assert.deepStrictEqual(
        resolveBlockLayoutStyle({ padding: '32px', widthPercent: 100, align: 'left' }),
        {
          paddingTop: '32px',
          paddingBottom: '32px',
          width: '100%',
        }
      );
    });

    void it('applies percentage width and alignment margins when widthPercent is below 100', () => {
      assert.deepStrictEqual(
        resolveBlockLayoutStyle({ padding: '24px', widthPercent: 60, align: 'left' }),
        {
          paddingTop: '24px',
          paddingBottom: '24px',
          width: '60%',
          marginLeft: 0,
          marginRight: 'auto',
        }
      );

      assert.deepStrictEqual(
        resolveBlockLayoutStyle({ padding: '24px', widthPercent: 60, align: 'center' }),
        {
          paddingTop: '24px',
          paddingBottom: '24px',
          width: '60%',
          marginLeft: 'auto',
          marginRight: 'auto',
        }
      );

      assert.deepStrictEqual(
        resolveBlockLayoutStyle({ padding: '24px', widthPercent: 60, align: 'right' }),
        {
          paddingTop: '24px',
          paddingBottom: '24px',
          width: '60%',
          marginLeft: 'auto',
          marginRight: 0,
        }
      );
    });

    void it('omits width and alignment properties when applyWidth is false', () => {
      assert.deepStrictEqual(
        resolveBlockLayoutStyle(
          { padding: '48px', widthPercent: 50, align: 'right' },
          { applyWidth: false }
        ),
        {
          paddingTop: '48px',
          paddingBottom: '48px',
        }
      );
    });
  });
});
