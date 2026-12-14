import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  hasResponsiveOverrides,
  resolveBoxResponsiveProps,
  resolveFlexResponsiveProps,
  resolveGridResponsiveProps,
  resolveResponsiveVisibilityClass,
  resolveSectionResponsiveProps,
} from '../utils/responsive-utils.ts';

void describe('responsive-utils', () => {
  void describe('resolveResponsiveVisibilityClass', () => {
    void it('returns cms-hide-tablet and cms-hide-mobile in editing mode as well (WYSIWYG)', () => {
      const cls = resolveResponsiveVisibilityClass(
        { tablet: { hidden: true }, mobile: { hidden: true } },
        true
      );
      assert.strictEqual(cls, 'cms-hide-tablet cms-hide-mobile');
    });

    void it('returns cms-hide-tablet and cms-hide-mobile in public mode when hidden is true', () => {
      assert.strictEqual(
        resolveResponsiveVisibilityClass({ tablet: { hidden: true } }, false),
        'cms-hide-tablet'
      );
      assert.strictEqual(
        resolveResponsiveVisibilityClass({ mobile: { hidden: true } }, false),
        'cms-hide-mobile'
      );
      assert.strictEqual(
        resolveResponsiveVisibilityClass(
          { tablet: { hidden: true }, mobile: { hidden: true } },
          false
        ),
        'cms-hide-tablet cms-hide-mobile'
      );
    });
  });

  void describe('resolveGridResponsiveProps', () => {
    void it('steps down multi-column grids automatically on tablet and mobile', () => {
      const result = resolveGridResponsiveProps(4, 16, undefined);
      const style = result.style as Record<string, string>;

      assert.strictEqual(result.className, 'cms-grid-responsive');
      assert.strictEqual(style.display, 'grid');
      assert.strictEqual(style.gridTemplateColumns, 'repeat(4, minmax(0, 1fr))');
      assert.strictEqual(style.gap, '16px');
      assert.strictEqual(style['--cms-gap-base'], '16px');
      assert.strictEqual(style['--cms-grid-cols-tablet'], 'repeat(2, minmax(0, 1fr))');
      assert.strictEqual(style['--cms-grid-cols-mobile'], 'repeat(1, minmax(0, 1fr))');
    });

    void it('respects explicit tablet and mobile column and gap overrides', () => {
      const result = resolveGridResponsiveProps(4, 16, {
        tablet: { columns: 3, gap: 12 },
        mobile: { columns: 2, gap: 8 },
      });
      const style = result.style as Record<string, string>;

      assert.strictEqual(style['--cms-grid-cols-tablet'], 'repeat(3, minmax(0, 1fr))');
      assert.strictEqual(style['--cms-grid-cols-mobile'], 'repeat(2, minmax(0, 1fr))');
      assert.strictEqual(style['--cms-gap-tablet'], '12px');
      assert.strictEqual(style['--cms-gap-mobile'], '8px');
    });

    void it('clamps out-of-range columns and gap values', () => {
      const result = resolveGridResponsiveProps(99, -10, {
        tablet: { columns: 0 as 1, gap: 200 },
      });
      const style = result.style as Record<string, string>;

      assert.strictEqual(style.gridTemplateColumns, 'repeat(5, minmax(0, 1fr))');
      assert.strictEqual(style.gap, '0px');
      assert.strictEqual(style['--cms-grid-cols-tablet'], 'repeat(1, minmax(0, 1fr))');
      assert.strictEqual(style['--cms-gap-tablet'], '64px');
    });
  });

  void describe('resolveFlexResponsiveProps', () => {
    void it('emits mobile flex direction, gap, and justify CSS vars and class', () => {
      const result = resolveFlexResponsiveProps('row', 24, 'between', {
        mobile: { direction: 'column', gap: 12, justify: 'center' },
      });
      const style = result.style as Record<string, string>;

      assert.strictEqual(result.className, 'cms-flex-responsive');
      assert.strictEqual(style['--cms-flex-dir-base'], 'row');
      assert.strictEqual(style['--cms-gap-base'], '24px');
      assert.strictEqual(style['--cms-justify-base'], 'space-between');
      assert.strictEqual(style['--cms-flex-dir-mobile'], 'column');
      assert.strictEqual(style['--cms-gap-mobile'], '12px');
      assert.strictEqual(style['--cms-justify-mobile'], 'center');
    });

    void it('returns empty className and style when no overrides are defined', () => {
      const result = resolveFlexResponsiveProps('row', 16, 'start', undefined);
      assert.strictEqual(result.className, '');
      assert.deepStrictEqual(result.style, {});
    });
  });

  void describe('resolveBoxResponsiveProps', () => {
    void it('emits tablet and mobile widthPercent clamped to [10, 100]', () => {
      const result = resolveBoxResponsiveProps({
        tablet: { widthPercent: 50 },
        mobile: { widthPercent: 100 },
      });
      const style = result.style as Record<string, string>;

      assert.ok(result.className.includes('cms-box-responsive'));
      assert.strictEqual(style['--cms-width-tablet'], '50%');
      assert.strictEqual(style['--cms-width-mobile'], '100%');

      const clamped = resolveBoxResponsiveProps({
        tablet: { widthPercent: 2 },
        mobile: { widthPercent: 150 },
      });
      const clampedStyle = clamped.style as Record<string, string>;
      assert.strictEqual(clampedStyle['--cms-width-tablet'], '10%');
      assert.strictEqual(clampedStyle['--cms-width-mobile'], '100%');
    });
  });

  void describe('resolveSectionResponsiveProps', () => {
    void it('emits mobile paddingBox px custom properties', () => {
      const result = resolveSectionResponsiveProps({
        mobile: {
          paddingBox: { mode: 'axis', top: 16, right: 12, bottom: 16, left: 12 },
        },
      });
      const style = result.style as Record<string, string>;

      assert.ok(result.className.includes('cms-section-responsive'));
      assert.strictEqual(style['--cms-pad-top-mobile'], '16px');
      assert.strictEqual(style['--cms-pad-right-mobile'], '12px');
      assert.strictEqual(style['--cms-pad-bottom-mobile'], '16px');
      assert.strictEqual(style['--cms-pad-left-mobile'], '12px');
    });
  });

  void describe('hasResponsiveOverrides', () => {
    void it('returns false when empty and true when any override is present', () => {
      assert.strictEqual(hasResponsiveOverrides(undefined), false);
      assert.strictEqual(hasResponsiveOverrides({}), false);
      assert.strictEqual(hasResponsiveOverrides({ tablet: { hidden: true } }), true);
      assert.strictEqual(hasResponsiveOverrides({ mobile: { gap: 8 } }), true);
    });
  });
});
