import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { CTA1_DEFAULT_PROPS } from '@/editor-kit/blocks/cta/cta1-preset';
import { CTA2_DEFAULT_PROPS } from '@/editor-kit/blocks/cta/cta2-preset';
import { CTA_FEATURE_DEFAULT_PROPS } from '@/editor-kit/blocks/cta/cta-feature-preset';
import { FeatureHighlight } from '@/features/editor/components/feature/feature-highlight';
import { FeatureHighlightVariantContext } from '@/features/editor/components/feature/feature-highlight-context';
import { FeatureHighlightList } from '@/features/editor/components/feature/feature-highlight-list';
import { BLOCK_CATEGORIES } from '@/features/editor/components/block-categories';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const puckConfigSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/config/puck-config.tsx'),
  'utf8'
);
const blockComponentsSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/config/block-components.tsx'),
  'utf8'
);

type Node = { type: string; props: Record<string, unknown> };

function asNode(value: unknown): Node {
  assert.ok(value && typeof value === 'object', 'expected a block node');
  const node = value as Node;
  assert.equal(typeof node.type, 'string');
  return node;
}

function childrenOf(node: Node): Node[] {
  const items = node.props.items;
  assert.ok(Array.isArray(items), `${node.type} should hold slot children`);
  return items.map(asNode);
}

function slotOf(node: Node, slot: string): Node[] {
  const items = node.props[slot];
  assert.ok(Array.isArray(items), `${node.type} should hold slot children in ${slot}`);
  return items.map(asNode);
}

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

const bannerSection: Node = { type: 'CTA1', props: CTA1_DEFAULT_PROPS };
const splitSection: Node = { type: 'CTA2', props: CTA2_DEFAULT_PROPS };

void describe('cta banner preset', () => {
  void it('is a light Section band with a bottom hairline and the page column', () => {
    const props = CTA1_DEFAULT_PROPS;

    assert.equal(props.background, 'surface');
    assert.equal(props.borderSides, 'bottom');
    assert.equal(props.borderColor, '#e5e7eb');
    assert.equal(props.contentWidth, 'page');
    assert.deepEqual(props.layout.paddingBox, {
      mode: 'axis',
      top: 64,
      right: 0,
      bottom: 64,
      left: 0,
    });
  });

  void it('splits into a copy cell and a newsletter cell', () => {
    assert.deepEqual(
      childrenOf(bannerSection).map((child) => child.type),
      ['ColumnGroupBlock']
    );

    const group = childrenOf(bannerSection)[0];
    assert.ok(group);
    assert.equal(group.props.alignItems, 'center');
    assert.equal(group.props.gap, 64);

    const cells = childrenOf(group);
    assert.deepEqual(
      cells.map((cell) => cell.type),
      ['ColumnBlock', 'ColumnBlock']
    );

    const [copyCell, actionCell] = cells;
    assert.ok(copyCell && actionCell);

    assert.deepEqual(
      childrenOf(copyCell).map((child) => child.type),
      ['Text', 'Text', 'Text']
    );
    assert.deepEqual(
      childrenOf(actionCell).map((child) => child.type),
      ['FormBlock', 'Text']
    );
  });

  void it('uses the eyebrow and section-title scales for the banner copy', () => {
    const [copyCell] = childrenOf(childrenOf(bannerSection)[0] as Node);
    assert.ok(copyCell);

    const [eyebrow, heading, description] = childrenOf(copyCell);
    assert.ok(eyebrow && heading && description);

    assert.equal(eyebrow.props.sizePreset, 'eyebrow');
    assert.equal(eyebrow.props.textTransform, 'uppercase');
    assert.equal(eyebrow.props.content, 'Newsletter');

    assert.equal(heading.props.as, 'h2');
    assert.equal(heading.props.sizePreset, 'section-title');

    assert.equal(description.props.fontSizePx, 16);
    assert.equal(description.props.lineHeight, 1.625);
  });

  void it('keeps the newsletter as a real form with a submit button', () => {
    const [, actionCell] = childrenOf(childrenOf(bannerSection)[0] as Node);
    assert.ok(actionCell);

    const [form, disclaimer] = childrenOf(actionCell);
    assert.ok(form && disclaimer);

    assert.equal(form.type, 'FormBlock');
    assert.equal(form.props.background, 'none');
    assert.equal(form.props.borderWidth, 0);
    assert.equal(form.props.boxShadow, 'none');

    const [row] = childrenOf(form);
    assert.ok(row);
    assert.equal(row.type, 'ColumnGroupBlock');

    const [fieldCell, buttonCell] = childrenOf(row);
    assert.ok(fieldCell && buttonCell);

    // The field carries a label above the control, so the row aligns cell
    // bottoms and the button cell pins its content to that bottom edge.
    assert.equal(row.props.alignItems, 'end');
    assert.equal(buttonCell.props.verticalAlign, 'end');

    const [field] = childrenOf(fieldCell);
    const [button] = childrenOf(buttonCell);
    assert.ok(field && button);

    assert.equal(field.type, 'FormInputBlock');
    assert.equal(field.props.type, 'email');
    assert.equal(field.props.name, 'email');
    assert.equal(field.props.required, true);

    assert.equal(button.type, 'FormButtonBlock');
    assert.equal(button.props.label, 'Subscribe');
    assert.equal(button.props.submitMode, 'action');

    assert.equal(disclaimer.props.fontSizePx, 12);
  });
});

void describe('cta split preset', () => {
  void it('is a light Section band with a bottom hairline and the page column', () => {
    const props = CTA2_DEFAULT_PROPS;

    assert.equal(props.background, 'surface');
    assert.equal(props.borderSides, 'bottom');
    assert.equal(props.borderColor, '#e5e7eb');
    assert.equal(props.contentWidth, 'page');
  });

  void it('splits into an intro cell and a checklist card', () => {
    assert.deepEqual(
      childrenOf(splitSection).map((child) => child.type),
      ['ColumnGroupBlock']
    );

    const group = childrenOf(splitSection)[0];
    assert.ok(group);
    assert.equal(group.props.alignItems, 'start');
    assert.equal(group.props.gap, 64);

    const [copyCell, cardCell] = childrenOf(group);
    assert.ok(copyCell && cardCell);

    assert.deepEqual(
      childrenOf(copyCell).map((child) => child.type),
      ['Text', 'Text', 'Text', 'ColumnGroupBlock']
    );

    assert.equal(cardCell.props.backgroundColor, '#fafafa');
    assert.equal(cardCell.props.borderWidth, 1);
    assert.equal(cardCell.props.borderColor, '#e5e7eb');
  });

  void it('keeps the badge as a chip and both buttons as real Button blocks', () => {
    const [copyCell] = childrenOf(childrenOf(splitSection)[0] as Node);
    assert.ok(copyCell);

    const [badge, heading, description, buttonRow] = childrenOf(copyCell);
    assert.ok(badge && heading && description && buttonRow);

    assert.equal(badge.props.chip, true);
    assert.equal(badge.props.content, 'Get Started');

    assert.equal(heading.props.as, 'h2');
    assert.equal(heading.props.sizePreset, 'section-title');

    assert.equal(description.props.fontSizePx, 16);

    const buttons = childrenOf(buttonRow).map((cell) => childrenOf(cell)[0]);
    assert.deepEqual(
      buttons.map((button) => button?.type),
      ['Button', 'Button']
    );

    const [primaryButton, secondaryButton] = buttons;
    assert.ok(primaryButton && secondaryButton);
    assert.equal(primaryButton.props.href, '/contact');
    assert.equal(secondaryButton.props.href, '/services');
    assert.equal(secondaryButton.props.variant, 'outline');
  });

  void it('uses inline highlight rows inside the checklist card', () => {
    const [, cardCell] = childrenOf(childrenOf(splitSection)[0] as Node);
    assert.ok(cardCell);

    const [list] = childrenOf(cardCell);
    assert.ok(list);
    assert.equal(list.type, 'FeatureHighlightList');
    assert.equal(list.props.variant, 'inline');

    const rows = childrenOf(list);
    assert.equal(rows.length, 3);
    for (const row of rows) {
      assert.equal(row.type, 'FeatureHighlight');
      const [text] = slotOf(row, 'items');
      assert.ok(text);
      assert.equal(text.type, 'Text');
      assert.equal(text.props.fontSizePx, 14);
    }
  });
});

void describe('cta checklist row rendering', () => {
  void it('renders the inline variant supplied by the list', () => {
    const markup = renderToStaticMarkup(
      createElement(
        FeatureHighlightVariantContext.Provider,
        { value: 'inline' },
        createElement(FeatureHighlight, {
          id: 'row-1',
          puck: publicPuck,
          icon: 'check-circle',
          items: () => createElement('p', null, 'Clear communication'),
        } as unknown as Parameters<typeof FeatureHighlight>[0])
      )
    );

    assert.match(markup, /flex items-start gap-3/);
    assert.match(markup, /h-4 w-4/);
    assert.match(markup, /Clear communication/);
  });

  void it('renders framed rows by default', () => {
    const markup = renderToStaticMarkup(
      createElement(FeatureHighlight, {
        id: 'row-1',
        puck: publicPuck,
        icon: 'globe',
        items: () => createElement('p', null, 'Cross-region alignment'),
      } as unknown as Parameters<typeof FeatureHighlight>[0])
    );

    assert.match(markup, /flex items-start gap-4/);
    assert.match(markup, /h-10 w-10/);
  });

  void it('uses the flush inline list spacing and the offset framed spacing', () => {
    const slot = ({ className }: { className?: string }) => createElement('div', { className });

    const inline = renderToStaticMarkup(
      createElement(FeatureHighlightList, {
        id: 'list-1',
        puck: publicPuck,
        variant: 'inline',
        items: slot,
      } as unknown as Parameters<typeof FeatureHighlightList>[0])
    );
    assert.match(inline, /flex flex-col gap-4/);
    assert.doesNotMatch(inline, /mt-8/);

    const framed = renderToStaticMarkup(
      createElement(FeatureHighlightList, {
        id: 'list-1',
        puck: publicPuck,
        items: slot,
      } as unknown as Parameters<typeof FeatureHighlightList>[0])
    );
    assert.match(framed, /mt-8 flex flex-col gap-5/);
  });

  void it('defaults a new checklist row to one inline line of copy', () => {
    assert.equal(CTA_FEATURE_DEFAULT_PROPS.icon, 'check-circle');
    assert.equal(CTA_FEATURE_DEFAULT_PROPS.items[0]?.type, 'Text');
  });
});

void describe('cta registration', () => {
  void it('registers both presets as Section bands without appearance fields', () => {
    assert.match(puckConfigSource, /CTA1:\s*\{\s*\.\.\.sectionComponentConfig/);
    assert.match(puckConfigSource, /label:\s*'CTA Banner'/);
    assert.match(puckConfigSource, /defaultProps:\s*CTA1_DEFAULT_PROPS/);
    assert.match(puckConfigSource, /CTA2:\s*\{\s*\.\.\.sectionComponentConfig/);
    assert.match(puckConfigSource, /label:\s*'CTA Split'/);
    assert.match(puckConfigSource, /defaultProps:\s*CTA2_DEFAULT_PROPS/);

    for (const start of [
      puckConfigSource.indexOf('CTA1: {'),
      puckConfigSource.indexOf('CTA2: {'),
    ]) {
      assert.ok(start > 0);
      const end = puckConfigSource.indexOf('defaultProps:', start);
      const entry = puckConfigSource.slice(start, end);
      for (const field of ['theme:', 'actionType:', 'features:', 'primaryButton:']) {
        assert.ok(!entry.includes(field), `CTA presets should not expose ${field}`);
      }
    }
  });

  void it('exposes the row style on the internal list but not the palette', () => {
    assert.match(blockComponentsSource, /variant:\s*\{/);
    assert.match(blockComponentsSource, /label:\s*'Inline check'/);

    const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.ok(!paletteNames.includes('FeatureHighlightList'));
    assert.ok(!paletteNames.includes('FeatureHighlight'));
  });

  void it('stays in the Design panel instead of the Block palette', () => {
    const paletteNames: string[] = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );

    // Team and both CTA presets are Design-panel sections, not palette blocks.
    for (const name of ['TeamSection', 'CTA1', 'CTA2']) {
      assert.ok(!paletteNames.includes(name), `${name} should not be a palette block`);
    }

    const designCategory = /sections:\s*\{[^}]*\}/.exec(puckConfigSource);
    assert.ok(designCategory, 'the Design panel should still group these presets');
    assert.ok(designCategory[0].includes("'TeamSection'"));
    assert.ok(designCategory[0].includes("'CTA1'"));
    assert.ok(designCategory[0].includes("'CTA2'"));
  });
});
