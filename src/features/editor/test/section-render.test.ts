import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { LayoutFieldProps, SectionBlockProps } from '../types.ts';
import { SectionBlock } from '../components/blocks/SectionBlock.tsx';
import {
  MAX_SECTION_BORDER_RADIUS,
  MAX_SECTION_BORDER_WIDTH,
  SECTION_BACKGROUNDS,
  clampSectionBorderRadius,
  clampSectionBorderWidth,
  normalizeSectionBackground,
  normalizeSectionBorderSide,
  normalizeSectionBorderStyle,
  normalizeSectionContentWidth,
  normalizeSectionHeightMode,
  resolveSectionBackgroundFromHex,
  resolveSectionBackgroundHex,
  resolveSectionHeightMode,
  resolveSectionStyle,
  resolveSectionSurfaceClass,
} from '../utils/section-utils.ts';
import { isVerticallyLockedBlock } from '../utils/resize-aspect-utils.ts';

const paddedLayout: Partial<LayoutFieldProps> = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 32, right: 24, bottom: 40, left: 24 },
  widthPercent: 100,
  align: 'center',
};

void describe('section background', () => {
  void it('falls back to none for unknown values', () => {
    assert.equal(normalizeSectionBackground('chartreuse'), 'none');
    assert.equal(normalizeSectionBackground(undefined), 'none');
    assert.equal(normalizeSectionBackground('paper'), 'paper');
    assert.deepEqual(SECTION_BACKGROUNDS[0], 'none');
  });

  void it('maps presets to static tailwind classes', () => {
    assert.equal(resolveSectionSurfaceClass('paper'), 'bg-paper');
    assert.equal(resolveSectionSurfaceClass('paper-alt'), 'bg-paper-alt');
    assert.equal(resolveSectionSurfaceClass('accent-dark'), 'bg-accent-dark');
    assert.equal(resolveSectionSurfaceClass('none'), '');
    assert.equal(resolveSectionSurfaceClass('custom'), '');
  });

  void it('round-trips swatch hexes onto presets', () => {
    assert.equal(resolveSectionBackgroundFromHex('#f7f6f2'), 'paper');
    assert.equal(resolveSectionBackgroundFromHex('#1B633E'), 'accent');
    assert.equal(resolveSectionBackgroundFromHex('#123456'), 'custom');
    assert.equal(resolveSectionBackgroundFromHex(''), 'none');

    assert.equal(resolveSectionBackgroundHex('paper', ''), '#f7f6f2');
    assert.equal(resolveSectionBackgroundHex('custom', '#123456'), '#123456');
    assert.equal(resolveSectionBackgroundHex('none', '#123456'), '');
  });
});

void describe('section style', () => {
  void it('applies layout padding on the section itself', () => {
    const style = resolveSectionStyle({ layout: paddedLayout, background: 'none' });

    assert.equal(style.paddingTop, '32px');
    assert.equal(style.paddingRight, '24px');
    assert.equal(style.paddingBottom, '40px');
    assert.equal(style.paddingLeft, '24px');
    assert.equal(style.minHeight, undefined);
    assert.equal(style.backgroundColor, undefined);
  });

  void it('writes a custom background colour only for the custom preset', () => {
    assert.equal(
      resolveSectionStyle({
        layout: paddedLayout,
        background: 'custom',
        backgroundColor: '#123456',
      }).backgroundColor,
      '#123456'
    );
    assert.equal(
      resolveSectionStyle({ layout: paddedLayout, background: 'paper', backgroundColor: '#123456' })
        .backgroundColor,
      undefined
    );
  });

  void it('emits border styles only when a width is set', () => {
    const withoutBorder = resolveSectionStyle({
      layout: paddedLayout,
      borderWidth: 0,
      borderStyle: 'dashed',
      borderColor: '#000000',
    });
    assert.equal(withoutBorder.borderWidth, undefined);
    assert.equal(withoutBorder.borderStyle, undefined);

    const withBorder = resolveSectionStyle({
      layout: paddedLayout,
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: '',
    });
    assert.equal(withBorder.borderWidth, '2px');
    assert.equal(withBorder.borderStyle, 'dashed');
    assert.equal(withBorder.borderColor, 'currentColor');
  });

  void it('paints a single border edge when a side is chosen', () => {
    const style = resolveSectionStyle({
      layout: paddedLayout,
      borderWidth: 2,
      borderStyle: 'solid',
      borderSides: 'bottom',
      borderColor: '#000000',
    });

    // The shorthand would paint all four edges, so per-side mode writes longhands.
    assert.equal(style.borderWidth, undefined);
    assert.equal(style.borderBottomWidth, '2px');
    assert.equal(style.borderTopWidth, '0px');
    assert.equal(style.borderRightWidth, '0px');
    assert.equal(style.borderLeftWidth, '0px');
    assert.equal(style.borderStyle, 'solid');

    const all = resolveSectionStyle({ layout: paddedLayout, borderWidth: 2, borderSides: 'all' });
    assert.equal(all.borderWidth, '2px');
  });

  void it('normalizes border edges and content width', () => {
    assert.equal(normalizeSectionBorderSide('bottom'), 'bottom');
    assert.equal(normalizeSectionBorderSide('wobbly'), 'all');
    assert.equal(normalizeSectionBorderSide(undefined), 'all');

    assert.equal(normalizeSectionContentWidth('page'), 'page');
    assert.equal(normalizeSectionContentWidth('narrow'), 'narrow');
    assert.equal(normalizeSectionContentWidth('weird'), 'full');
    assert.equal(normalizeSectionContentWidth(undefined), 'full');
  });

  void it('clamps border width and radius into their ranges', () => {
    assert.equal(clampSectionBorderWidth(-4), 0);
    assert.equal(clampSectionBorderWidth(2.6), 3);
    assert.equal(clampSectionBorderWidth('nope'), 0);
    assert.equal(clampSectionBorderWidth(99), MAX_SECTION_BORDER_WIDTH);

    assert.equal(clampSectionBorderRadius(-1), 0);
    assert.equal(clampSectionBorderRadius(7.4), 7);
    assert.equal(clampSectionBorderRadius(999), MAX_SECTION_BORDER_RADIUS);

    assert.equal(normalizeSectionBorderStyle('wobbly'), 'solid');
    assert.equal(normalizeSectionBorderStyle('dotted'), 'dotted');
  });

  void it('renders radius as an inline length', () => {
    const style = resolveSectionStyle({ layout: paddedLayout, borderRadius: 12 });
    assert.equal(style.borderRadius, '12px');
  });

  void it('fills the block wrapper so the root owns the percentage width', () => {
    // BlockWidthWrapper applies `layout.widthPercent`; the section must not
    // apply it again or the two percentages multiply.
    const style = resolveSectionStyle({ layout: paddedLayout, widthMode: 'fill' });
    assert.equal(style.width, '100%');
  });

  void it('hugs its content when the width mode is fit', () => {
    const style = resolveSectionStyle({
      layout: { ...paddedLayout, widthPercent: 50 },
      widthMode: 'fit',
    });

    assert.equal(style.width, 'fit-content');
  });
});

void describe('section height', () => {
  void it('uses the small viewport unit for fill screen', () => {
    const style = resolveSectionStyle({
      layout: { ...paddedLayout, minHeightPx: 320 },
      heightMode: 'fill',
    });

    // One control wins: a stored pixel height is ignored while filling the screen.
    assert.equal(style.minHeight, '100svh');
  });

  void it('keeps a dragged height as a minimum', () => {
    const style = resolveSectionStyle({
      layout: { ...paddedLayout, minHeightPx: 320 },
      heightMode: 'auto',
    });

    assert.equal(style.minHeight, '320px');
  });

  void it('reports a stored height as the custom mode', () => {
    assert.equal(resolveSectionHeightMode('auto', { minHeightPx: 320 }), 'custom');
    assert.equal(resolveSectionHeightMode('auto', { minHeightPx: 0 }), 'auto');
    assert.equal(resolveSectionHeightMode('fill', { minHeightPx: 320 }), 'fill');
    assert.equal(resolveSectionHeightMode('custom', {}), 'custom');
    assert.equal(normalizeSectionHeightMode('weird'), 'auto');
  });

  void it('seeds a custom height picked from the inspector', () => {
    const style = resolveSectionStyle({ layout: paddedLayout, heightMode: 'custom' });
    assert.equal(style.minHeight, '480px');
  });

  void it('has no minimum height in auto mode', () => {
    assert.equal(
      resolveSectionStyle({ layout: paddedLayout, heightMode: 'auto' }).minHeight,
      undefined
    );
  });
});

void describe('section vertical resize lock', () => {
  void it('locks the height while the section fills the screen', () => {
    assert.equal(isVerticallyLockedBlock('SectionBlock', { heightMode: 'fill' }), true);
    assert.equal(isVerticallyLockedBlock('SectionBlock', { heightMode: 'auto' }), false);
    assert.equal(isVerticallyLockedBlock('SectionBlock', { heightMode: 'custom' }), false);
    // The Navbar shares the section shell.
    assert.equal(isVerticallyLockedBlock('Navbar', { heightMode: 'fill' }), true);
    assert.equal(isVerticallyLockedBlock('Navbar', { heightMode: 'auto' }), false);
  });
});

const publicSection = (props: Partial<SectionBlockProps>) =>
  renderToStaticMarkup(
    createElement(SectionBlock, {
      id: 'section-1',
      puck: { isEditing: false },
      layout: paddedLayout,
      ...props,
    } as unknown as Parameters<typeof SectionBlock>[0])
  );

void describe('published section markup', () => {
  void it('renders the sanitized anchor id and the preset surface class', () => {
    const markup = publicSection({ anchorId: '#Pricing Plans', background: 'paper' });

    assert.match(markup, /^<section /);
    assert.match(markup, /id="pricing-plans"/);
    assert.match(markup, /bg-paper/);
    assert.match(markup, /padding-top:32px/);
    assert.match(markup, /padding-bottom:40px/);
    assert.doesNotMatch(markup, /min-height/);
  });

  void it('omits the id when the anchor is empty', () => {
    const markup = publicSection({ anchorId: '', background: 'none' });

    assert.doesNotMatch(markup, /id="/);
    assert.doesNotMatch(markup, /bg-/);
  });

  void it('aligns the section content only when an alignment is chosen', () => {
    function TestSlot({ className }: { className?: string }) {
      return createElement('div', { className, 'data-test-slot': 'true' });
    }

    const centred = publicSection({ contentAlign: 'center', items: TestSlot as never });

    assert.match(centred, /cms-section-content/);
    assert.match(centred, /items-center/);

    const legacy = publicSection({ items: TestSlot as never });

    assert.doesNotMatch(legacy, /cms-section-content/);
    assert.doesNotMatch(legacy, /items-center/);
  });

  void it('caps the content to the page column only when asked', () => {
    function TestSlot({ className }: { className?: string }) {
      return createElement('div', { className, 'data-test-slot': 'true' });
    }

    const page = publicSection({ contentWidth: 'page', items: TestSlot as never });
    assert.match(page, /cms-page-container/);

    const full = publicSection({ contentWidth: 'full', items: TestSlot as never });
    assert.doesNotMatch(full, /cms-page-container/);

    const narrow = publicSection({ contentWidth: 'narrow', items: TestSlot as never });
    assert.match(narrow, /max-w-3xl/);
    assert.doesNotMatch(narrow, /cms-page-container/);

    // Legacy pages without the prop keep the full-width behaviour.
    const legacy = publicSection({ items: TestSlot as never });
    assert.doesNotMatch(legacy, /cms-page-container/);
  });

  void it('writes a custom background and border as inline styles', () => {
    const markup = publicSection({
      background: 'custom',
      backgroundColor: '#123456',
      borderWidth: 2,
      borderStyle: 'dashed',
      borderColor: '#654321',
      borderRadius: 8,
    });

    assert.match(markup, /background-color:#123456/);
    assert.match(markup, /border-width:2px/);
    assert.match(markup, /border-style:dashed/);
    assert.match(markup, /border-color:#654321/);
    assert.match(markup, /border-radius:8px/);
  });

  void it('uses the viewport unit when the section fills the screen', () => {
    const markup = publicSection({
      heightMode: 'fill',
      layout: { ...paddedLayout, minHeightPx: 300 },
    });

    assert.match(markup, /min-height:100svh/);
  });

  void it('drops sections hidden from the toolbar out of preview and the site', () => {
    assert.equal(publicSection({ hiddenOnSite: true }), '');

    assert.match(publicSection({ hiddenOnSite: false }), /^<section /);
    // Pages saved before the flag existed keep rendering.
    assert.match(publicSection({}), /^<section /);
  });
});
