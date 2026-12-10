import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import type { LayoutFieldProps, SpacingValue, TextAlign } from '../types.ts';
import {
  DEFAULT_BLOCK_ALIGNMENT,
  DEFAULT_BLOCK_MIN_HEIGHT_PX,
  DEFAULT_BLOCK_WIDTH_PERCENT,
  MAX_BLOCK_HEIGHT_PX,
  MAX_BLOCK_WIDTH_PERCENT,
  MIN_BLOCK_HEIGHT_PX,
  MIN_BLOCK_WIDTH_PERCENT,
  type ResizableComponentData,
  buildComponentDataWithDimensions,
  buildComponentDataWithWidthPercent,
  calculateResizedHeightPx,
  calculateResizedWidthPercent,
  clampMinHeightPx,
  clampWidthPercent,
  getComponentAlign,
  getComponentMinHeightPx,
  getComponentWidthPercent,
  isLayoutResizableComponent,
  resolveBlockAlignment,
  resolveBlockLayoutStyle,
  resolveBlockWidthStyle,
  resolveLayoutProps,
  withLayoutDimensions,
  withLayoutWidthPercent,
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

    void it('applies fixed marginLeftPercent when defined', () => {
      assert.deepStrictEqual(resolveBlockWidthStyle({ widthPercent: 80, marginLeftPercent: 0 }), {
        widthPercent: 80,
        align: 'center',
        isResized: true,
        style: { width: '80%', marginLeft: '0%', marginRight: 'auto' },
      });

      assert.deepStrictEqual(resolveBlockWidthStyle({ widthPercent: 60, marginLeftPercent: 20 }), {
        widthPercent: 60,
        align: 'center',
        isResized: true,
        style: { width: '60%', marginLeft: '20%', marginRight: 'auto' },
      });
    });

    void it('shares the parent flex row when grow is set', () => {
      // Grow wins over a stored percentage so a box can move between Equal and
      // Custom without losing the width it would fall back to.
      assert.deepStrictEqual(resolveBlockWidthStyle({ grow: true, widthPercent: 25 }), {
        widthPercent: 100,
        align: 'center',
        isResized: true,
        style: { flex: '1 1 0%', minWidth: 0 },
      });

      assert.deepStrictEqual(resolveBlockWidthStyle({ grow: true, fitContent: true }), {
        widthPercent: 100,
        align: 'center',
        isResized: true,
        style: { flex: '1 1 0%', minWidth: 0 },
      });
    });

    void it('fits content width with a max-width and alignment margins when fitContent is set', () => {
      assert.deepStrictEqual(resolveBlockWidthStyle({ fitContent: true, align: 'left' }), {
        widthPercent: 100,
        align: 'left',
        isResized: true,
        style: { width: 'fit-content', maxWidth: '100%', marginLeft: 0, marginRight: 'auto' },
      });

      assert.deepStrictEqual(resolveBlockWidthStyle({ fitContent: true, align: 'right' }), {
        widthPercent: 100,
        align: 'right',
        isResized: true,
        style: { width: 'fit-content', maxWidth: '100%', marginLeft: 'auto', marginRight: 0 },
      });

      assert.deepStrictEqual(resolveBlockWidthStyle({ fitContent: true }), {
        widthPercent: 100,
        align: 'center',
        isResized: true,
        style: {
          width: 'fit-content',
          maxWidth: '100%',
          marginLeft: 'auto',
          marginRight: 'auto',
        },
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

    void it('scales delta by 2 for centered blocks so dragged edge follows cursor', () => {
      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: 100,
          containerWidth: 1000,
          edge: 'right',
          align: 'center',
        }),
        70
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: -100,
          containerWidth: 1000,
          edge: 'right',
          align: 'center',
        }),
        30
      );

      assert.strictEqual(
        calculateResizedWidthPercent({
          startWidthPercent: 50,
          deltaX: -100,
          containerWidth: 1000,
          edge: 'left',
          align: 'center',
        }),
        70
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

  void describe('isLayoutResizableComponent', () => {
    void it('returns true when component fields define layout even if item.props omits layout', () => {
      const item: ResizableComponentData = {
        type: 'Hero',
        props: { id: 'Hero-1', heading: 'Trusted Counsel' },
      };

      assert.strictEqual(isLayoutResizableComponent({ layout: { type: 'object' } }, item), true);
      assert.strictEqual(isLayoutResizableComponent({ layout: { type: 'object' } }, null), true);
    });

    void it('returns true when item.props defines layout even without fields metadata', () => {
      const item: ResizableComponentData = {
        type: 'CTA1',
        props: { id: 'CTA1-1', layout: { padding: '24px', widthPercent: 80 } },
      };

      assert.strictEqual(isLayoutResizableComponent(undefined, item), true);
      assert.strictEqual(isLayoutResizableComponent(null, item), true);
    });

    void it('returns false for non-layout components such as Space and nullish inputs', () => {
      const spaceItem: ResizableComponentData = {
        type: 'Space',
        props: { id: 'Space-1', size: '24px', direction: 'vertical' },
      };

      assert.strictEqual(
        isLayoutResizableComponent(
          { size: { type: 'select' }, direction: { type: 'radio' } },
          spaceItem
        ),
        false
      );
      assert.strictEqual(isLayoutResizableComponent(undefined, undefined), false);
      assert.strictEqual(isLayoutResizableComponent(null, null), false);
    });

    void it('returns false for fit-to-content layouts', () => {
      const linkItem: ResizableComponentData = {
        type: 'LinkBlock',
        props: { id: 'LinkBlock-1', layout: { fitContent: true } },
      };

      assert.strictEqual(
        isLayoutResizableComponent({ layout: { type: 'object' } }, linkItem),
        false
      );
      assert.strictEqual(isLayoutResizableComponent(undefined, linkItem), false);
    });

    void it('returns false for equal-share boxes that grow with their siblings', () => {
      const box: ResizableComponentData = {
        type: 'ColumnBlock',
        props: { id: 'ColumnBlock-1', layout: { grow: true } },
      };

      assert.strictEqual(isLayoutResizableComponent({ layout: { type: 'object' } }, box), false);
    });

    void it('lets cells resize while their width is derived from flex or content', () => {
      const fields = {
        layout: { type: 'object', objectFields: { widthPercent: { type: 'number' } } },
      };
      const growBox: ResizableComponentData = {
        type: 'ColumnBlock',
        props: { id: 'ColumnBlock-1', layout: { grow: true } },
      };
      const fitBox: ResizableComponentData = {
        type: 'ColumnBlock',
        props: { id: 'ColumnBlock-2', layout: { fitContent: true } },
      };

      assert.strictEqual(
        isLayoutResizableComponent(fields, growBox, { allowDerivedWidth: true }),
        true
      );
      assert.strictEqual(
        isLayoutResizableComponent(fields, fitBox, { allowDerivedWidth: true }),
        true
      );
      // Without the opt-in the derived-width rule still applies.
      assert.strictEqual(isLayoutResizableComponent(fields, growBox), false);
      assert.strictEqual(isLayoutResizableComponent(fields, fitBox), false);
    });

    void it('still rejects derived-width opt-in for components without a layout', () => {
      const spaceItem: ResizableComponentData = {
        type: 'Space',
        props: { id: 'Space-1', size: '24px' },
      };

      assert.strictEqual(
        isLayoutResizableComponent({ size: { type: 'select' } }, spaceItem, {
          allowDerivedWidth: true,
        }),
        false
      );
    });

    void it('returns false when the layout field has no percentage width control', () => {
      const fields = {
        layout: {
          type: 'object',
          objectFields: { paddingBox: { type: 'custom' }, align: { type: 'radio' } },
        },
      };
      const legacyItem: ResizableComponentData = {
        type: 'LinkBlock',
        props: { id: 'LinkBlock-1', layout: { padding: '0px' } },
      };

      assert.strictEqual(isLayoutResizableComponent(fields, legacyItem), false);
    });
  });

  void describe('getComponentWidthPercent', () => {
    void it('defaults to 100 for nullish items, missing layout, or invalid layout shapes', () => {
      assert.strictEqual(getComponentWidthPercent(undefined), 100);
      assert.strictEqual(getComponentWidthPercent(null), 100);
      assert.strictEqual(getComponentWidthPercent({ type: 'Hero', props: { id: 'Hero-1' } }), 100);
      assert.strictEqual(
        getComponentWidthPercent({ type: 'Hero', props: { id: 'Hero-1', layout: null } }),
        100
      );
      assert.strictEqual(
        getComponentWidthPercent({ type: 'Hero', props: { id: 'Hero-1', layout: ['80%'] } }),
        100
      );
      assert.strictEqual(
        getComponentWidthPercent({ type: 'Hero', props: { id: 'Hero-1', layout: 'invalid' } }),
        100
      );
    });

    void it('returns clamped and rounded widthPercent when layout specifies a numeric value', () => {
      assert.strictEqual(
        getComponentWidthPercent({
          type: 'Hero',
          props: { id: 'Hero-1', layout: { padding: '32px', widthPercent: 72.4 } },
        }),
        72
      );
      assert.strictEqual(
        getComponentWidthPercent({
          type: 'Hero',
          props: { id: 'Hero-1', layout: { padding: '32px', widthPercent: 4 } },
        }),
        10
      );
      assert.strictEqual(
        getComponentWidthPercent({
          type: 'Hero',
          props: { id: 'Hero-1', layout: { padding: '32px', widthPercent: 140 } },
        }),
        100
      );
    });
  });

  void describe('withLayoutWidthPercent', () => {
    void it('preserves valid padding including 0px and omits align when previously absent', () => {
      const original = { padding: '0px', widthPercent: 100 } as const;
      const updated = withLayoutWidthPercent(original, 75);

      assert.deepStrictEqual(updated, { padding: '0px', widthPercent: 75 });
      assert.strictEqual('align' in updated, false);
      assert.strictEqual(original.widthPercent, 100);
    });

    void it('preserves valid align, clamps widthPercent, and normalizes invalid fields without mutating input', () => {
      const original: Record<string, unknown> = {
        padding: '   ',
        widthPercent: 50,
        align: 'justify',
      };

      const updated = withLayoutWidthPercent(original, 150);

      assert.deepStrictEqual(updated, {
        padding: '0px',
        widthPercent: 100,
        align: 'center',
      });
      assert.strictEqual(original.padding, '   ');
      assert.strictEqual(original.widthPercent, 50);
      assert.strictEqual(original.align, 'justify');

      assert.deepStrictEqual(withLayoutWidthPercent({ padding: '48px', align: 'left' }, 4), {
        padding: '48px',
        widthPercent: 10,
        align: 'left',
      });
      assert.deepStrictEqual(withLayoutWidthPercent(null, 65.6), {
        padding: '0px',
        widthPercent: 66,
      });
    });
  });

  void describe('buildComponentDataWithWidthPercent', () => {
    void it('returns an immutable updated component preserving unrelated props, nested slots, readOnly, and layout metadata', () => {
      const nestedItem = { type: 'Text', props: { id: 'Text-1', content: 'Nested' } };
      const originalLayout: LayoutFieldProps = {
        padding: '48px',
        widthPercent: 100,
        align: 'right',
      };
      const originalItem: ResizableComponentData = {
        type: 'Grid',
        readOnly: { columns: true },
        props: {
          id: 'Grid-1',
          heading: 'Practice Areas',
          theme: 'dark',
          items: [nestedItem],
          layout: originalLayout,
        },
      };

      const nextItem = buildComponentDataWithWidthPercent(originalItem, 64.6);

      assert.notStrictEqual(nextItem, originalItem);
      assert.notStrictEqual(nextItem.props, originalItem.props);
      assert.notStrictEqual(nextItem.props.layout, originalLayout);
      assert.strictEqual(nextItem.type, 'Grid');
      assert.deepStrictEqual(nextItem.readOnly, { columns: true });
      assert.strictEqual(nextItem.props.id, 'Grid-1');
      assert.strictEqual(nextItem.props.heading, 'Practice Areas');
      assert.strictEqual(nextItem.props.theme, 'dark');
      assert.strictEqual(nextItem.props.items, originalItem.props.items);
      assert.deepStrictEqual(nextItem.props.layout, {
        padding: '48px',
        widthPercent: 65,
        align: 'right',
      });

      assert.strictEqual(originalLayout.widthPercent, 100);
      assert.strictEqual(originalLayout.align, 'right');
      assert.strictEqual(originalLayout.padding, '48px');
    });

    void it('handles missing or malformed props.layout cleanly', () => {
      const itemWithoutLayout: ResizableComponentData = {
        type: 'Hero',
        props: { id: 'Hero-1', heading: 'Firm Overview' },
      };

      const nextFromMissing = buildComponentDataWithWidthPercent(itemWithoutLayout, 80);
      assert.deepStrictEqual(nextFromMissing.props.layout, {
        padding: '0px',
        widthPercent: 80,
      });
      assert.strictEqual('layout' in itemWithoutLayout.props, false);

      const itemWithMalformedLayout: ResizableComponentData = {
        type: 'Hero',
        props: { id: 'Hero-2', layout: 'broken' },
      };
      const nextFromMalformed = buildComponentDataWithWidthPercent(itemWithMalformedLayout, 45);
      assert.deepStrictEqual(nextFromMalformed.props.layout, {
        padding: '0px',
        widthPercent: 45,
      });
      assert.strictEqual(itemWithMalformedLayout.props.layout, 'broken');
    });
  });

  void describe('clampMinHeightPx', () => {
    void it('clamps values between MIN_BLOCK_HEIGHT_PX and MAX_BLOCK_HEIGHT_PX', () => {
      assert.strictEqual(clampMinHeightPx(100), 100);
      assert.strictEqual(clampMinHeightPx(MIN_BLOCK_HEIGHT_PX), MIN_BLOCK_HEIGHT_PX);
      assert.strictEqual(clampMinHeightPx(MAX_BLOCK_HEIGHT_PX), MAX_BLOCK_HEIGHT_PX);
      assert.strictEqual(clampMinHeightPx(30), MIN_BLOCK_HEIGHT_PX);
      assert.strictEqual(clampMinHeightPx(2500), MAX_BLOCK_HEIGHT_PX);
      assert.strictEqual(clampMinHeightPx(0), DEFAULT_BLOCK_MIN_HEIGHT_PX);
      assert.strictEqual(clampMinHeightPx(-50), DEFAULT_BLOCK_MIN_HEIGHT_PX);
      assert.strictEqual(clampMinHeightPx(null), DEFAULT_BLOCK_MIN_HEIGHT_PX);
      assert.strictEqual(clampMinHeightPx('invalid'), DEFAULT_BLOCK_MIN_HEIGHT_PX);
    });
  });

  void describe('getComponentMinHeightPx', () => {
    void it('reads clamped minHeightPx or defaults to 0', () => {
      assert.strictEqual(getComponentMinHeightPx(null), DEFAULT_BLOCK_MIN_HEIGHT_PX);
      assert.strictEqual(
        getComponentMinHeightPx({ type: 'Hero', props: { id: 'h1' } }),
        DEFAULT_BLOCK_MIN_HEIGHT_PX
      );
      assert.strictEqual(
        getComponentMinHeightPx({
          type: 'Hero',
          props: { id: 'h1', layout: { padding: '0px', minHeightPx: 350 } },
        }),
        350
      );
    });
  });

  void describe('calculateResizedHeightPx', () => {
    void it('calculates next height from startHeightPx and deltaY', () => {
      assert.strictEqual(calculateResizedHeightPx({ startHeightPx: 300, deltaY: 50 }), 350);
      assert.strictEqual(calculateResizedHeightPx({ startHeightPx: 300, deltaY: -50 }), 250);
      assert.strictEqual(
        calculateResizedHeightPx({ startHeightPx: 300, deltaY: -280 }),
        DEFAULT_BLOCK_MIN_HEIGHT_PX
      );
    });
  });

  void describe('getComponentAlign', () => {
    void it('reads alignment or defaults to center', () => {
      assert.strictEqual(getComponentAlign(null), 'center');
      assert.strictEqual(getComponentAlign({ type: 'Hero', props: { id: 'h1' } }), 'center');
      assert.strictEqual(
        getComponentAlign({
          type: 'Hero',
          props: { id: 'h1', layout: { padding: '0px', align: 'left' } },
        }),
        'left'
      );
      assert.strictEqual(
        getComponentAlign({
          type: 'Hero',
          props: { id: 'h1', layout: { padding: '0px', align: 'right' } },
        }),
        'right'
      );
    });
  });

  void describe('withLayoutDimensions and buildComponentDataWithDimensions', () => {
    void it('creates updated layout props preserving padding and supporting align override', () => {
      const layout = withLayoutDimensions({ padding: '32px', align: 'center' }, 80, 400, 'left');
      assert.deepStrictEqual(layout, {
        padding: '32px',
        widthPercent: 80,
        minHeightPx: 400,
        align: 'left',
      });
    });

    void it('omits minHeightPx when 0', () => {
      const layout = withLayoutDimensions({ padding: '16px' }, 90, 0);
      assert.deepStrictEqual(layout, {
        padding: '16px',
        widthPercent: 90,
      });
    });

    void it('preserves the padding box so section spacing survives a resize', () => {
      const paddingBox = { mode: 'all' as const, top: 32, right: 24, bottom: 40, left: 24 };
      const layout = withLayoutDimensions({ padding: '0px', paddingBox }, 60, 320);

      assert.deepStrictEqual(layout.paddingBox, paddingBox);
      assert.strictEqual(layout.widthPercent, 60);
      assert.strictEqual(layout.minHeightPx, 320);
    });

    void it('returns immutable updated component item with new dimensions', () => {
      const item: ResizableComponentData = {
        type: 'CTA',
        props: { id: 'cta-1', title: 'Contact Us', layout: { padding: '24px' } },
      };
      const updated = buildComponentDataWithDimensions(item, 75, 500, 'right');
      assert.notStrictEqual(updated, item);
      assert.notStrictEqual(updated.props, item.props);
      assert.deepStrictEqual(updated.props.layout, {
        padding: '24px',
        widthPercent: 75,
        minHeightPx: 500,
        align: 'right',
      });
    });
  });
});
