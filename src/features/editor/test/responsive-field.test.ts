import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { Children, createElement, isValidElement, type ReactElement, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  ResponsiveEditor,
  pruneBreakpointOverride,
  pruneResponsiveProps,
} from '../components/ResponsiveField.tsx';
import { FieldTabs } from '../components/FieldTabs.tsx';
import { createResponsiveField } from '../config/field-options.ts';

void describe('ResponsiveEditor', () => {
  void it('renders Desktop, Tablet, and Mobile tabs with Desktop helper text by default', () => {
    const markup = renderToStaticMarkup(
      createElement(ResponsiveEditor, {
        value: undefined,
        onChange: () => {},
        capabilities: { hide: true, columns: true, gap: true },
      })
    );

    assert.match(markup, /role="tablist"/);
    assert.match(markup, /role="tab"[^>]*aria-selected="true"[^>]*><span>Desktop<\/span>/);
    assert.match(markup, /role="tab"[^>]*aria-selected="false"[^>]*><span>Tablet<\/span>/);
    assert.match(markup, /role="tab"[^>]*aria-selected="false"[^>]*><span>Mobile<\/span>/);
    assert.match(markup, /Desktop uses the main Layout and Flow settings above/);
  });

  void it('renders only capability-gated controls when defaultTab="mobile"', () => {
    const markup = renderToStaticMarkup(
      createElement(ResponsiveEditor, {
        value: undefined,
        onChange: () => {},
        capabilities: { columns: true, gap: true, hide: true },
        defaultTab: 'mobile',
      })
    );

    assert.match(markup, /Hide on Mobile/);
    assert.match(markup, />Columns</);
    assert.match(markup, />Gap</);
    assert.doesNotMatch(markup, />Direction</);
    assert.doesNotMatch(markup, />Justify</);
    assert.doesNotMatch(markup, />Alignment</);
    assert.doesNotMatch(markup, />Width</);
    assert.doesNotMatch(markup, />Padding</);
  });

  void it('renders dot indicator and Reset button when active breakpoint has overrides', () => {
    const markup = renderToStaticMarkup(
      createElement(ResponsiveEditor, {
        value: { tablet: { hidden: true } },
        onChange: () => {},
        capabilities: { hide: true },
        defaultTab: 'tablet',
      })
    );

    assert.match(markup, /aria-label="Tablet has overrides"/);
    assert.match(markup, />Reset Tablet</);
  });

  void it('prunes empty overrides and clamps numeric values', () => {
    assert.strictEqual(pruneBreakpointOverride(undefined), undefined);
    assert.strictEqual(pruneBreakpointOverride({}), undefined);
    assert.strictEqual(pruneBreakpointOverride({ hidden: false }), undefined);
    assert.deepStrictEqual(pruneBreakpointOverride({ gap: 999, widthPercent: 2 }), {
      gap: 64,
      widthPercent: 10,
    });
    assert.strictEqual(pruneResponsiveProps({ tablet: {}, mobile: {} }), undefined);
    assert.deepStrictEqual(pruneResponsiveProps({ tablet: { hidden: true }, mobile: {} }), {
      tablet: { hidden: true },
    });
  });
});

void describe('createResponsiveField', () => {
  void it('returns a valid Puck CustomField descriptor', () => {
    const field = createResponsiveField({ hide: true, paddingBox: true });
    assert.strictEqual(field.type, 'custom');
    assert.strictEqual(field.label, 'Breakpoint Overrides');
    assert.strictEqual(typeof field.render, 'function');
  });
});

void describe('FieldTabs responsive slot', () => {
  void it('renders layout, appearance, and responsive in order inside Style tab', () => {
    const layoutEl = createElement('div', { 'data-slot': 'layout' }, 'LayoutSlot');
    const appearanceEl = createElement('div', { 'data-slot': 'appearance' }, 'AppearanceSlot');
    const responsiveEl = createElement('div', { 'data-slot': 'responsive' }, 'ResponsiveSlot');

    const tree = FieldTabs({
      layout: layoutEl,
      appearance: appearanceEl,
      responsive: responsiveEl,
    });

    assert.ok(isValidElement<{ children?: ReactNode }>(tree));
    const tabs = Children.toArray(tree.props.children).filter(
      (child): child is ReactElement<{ label?: string; children?: ReactNode }> =>
        isValidElement(child)
    );
    const styleTab = tabs.find((tab) => tab.props.label === 'Style');
    assert.ok(styleTab, 'Style FieldTab should be rendered');

    const styleChildren = Children.toArray(styleTab.props.children);
    assert.deepStrictEqual(
      styleChildren.map((child) =>
        isValidElement<{ 'data-slot'?: string }>(child) ? child.props['data-slot'] : null
      ),
      ['layout', 'appearance', 'responsive']
    );
  });

  void it('renders Style tab when only responsive slot is provided', () => {
    const responsiveEl = createElement('div', null, 'OnlyResponsive');
    const tree = FieldTabs({ responsive: responsiveEl });

    assert.ok(isValidElement<{ children?: ReactNode }>(tree));
    const tabs = Children.toArray(tree.props.children).filter(
      (child): child is ReactElement<{ label?: string; children?: ReactNode }> =>
        isValidElement(child)
    );
    const styleTab = tabs.find((tab) => tab.props.label === 'Style');
    assert.ok(styleTab, 'Style FieldTab should be rendered when only responsive is provided');
    const styleChildren = Children.toArray(styleTab.props.children);
    assert.strictEqual(styleChildren.length, 1);
    assert.match(renderToStaticMarkup(styleChildren[0]), /OnlyResponsive/);
  });
});
