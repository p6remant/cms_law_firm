import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { AccordionBlock } from '@/editor-kit/blocks/accordion/AccordionBlock';
import { FAQ1_DEFAULT_PROPS } from '@/editor-kit/blocks/faq/faq1-preset';
import { FAQ2_DEFAULT_PROPS } from '@/editor-kit/blocks/faq/faq2-preset';
import { BLOCK_CATEGORIES } from '@/features/editor/components/block-categories';
import type { AccordionGroupBlockProps } from '@/features/editor/types';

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

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

const centeredSection: Node = { type: 'FAQ1', props: FAQ1_DEFAULT_PROPS };
const splitSection: Node = { type: 'FAQ2', props: FAQ2_DEFAULT_PROPS };

/** The list node of FAQ Centered: the fourth child of the section. */
const centeredList = asNode(childrenOf(centeredSection)[3]);

/** The list node of FAQ Split: inside the second cell of the 50/50 row. */
const splitRow = asNode(childrenOf(splitSection)[0]);
const splitFaqCell = asNode(childrenOf(splitRow)[1]);
const splitList = asNode(childrenOf(splitFaqCell)[0]);

function renderAccordion(props: Record<string, unknown>): string {
  return renderToStaticMarkup(
    createElement(AccordionBlock, {
      id: 'accordion-1',
      puck: publicPuck,
      ...props,
    } as unknown as Parameters<typeof AccordionBlock>[0])
  );
}

void describe('faq centered preset', () => {
  void it('is a light Section band with a bottom hairline and a narrow reading column', () => {
    const props = FAQ1_DEFAULT_PROPS;

    assert.equal(props.background, 'surface');
    assert.equal(props.borderWidth, 1);
    assert.equal(props.borderSides, 'bottom');
    assert.equal(props.borderColor, '#e5e7eb');
    assert.equal(props.contentWidth, 'narrow');
    assert.equal(props.widthMode, 'fill');
    assert.deepEqual(props.layout.paddingBox, {
      mode: 'axis',
      top: 64,
      right: 0,
      bottom: 64,
      left: 0,
    });
  });

  void it('centers an eyebrow, heading and capped description', () => {
    const [eyebrow, heading, description] = childrenOf(centeredSection);

    assert.ok(eyebrow && heading && description);
    assert.equal(eyebrow.props.textTransform, 'uppercase');
    assert.equal(eyebrow.props.align, 'center');
    assert.equal(eyebrow.props.fontSizePx, 12);

    assert.equal(heading.props.as, 'h2');
    assert.equal(heading.props.sizePreset, 'section-title');
    assert.equal(heading.props.align, 'center');

    assert.equal(description.props.align, 'center');
    assert.equal(description.props.maxWidthPx, 672);
    assert.equal(description.props.lineHeight, 1.625);
  });

  void it('uses the Accordion block as the question list', () => {
    assert.equal(centeredList.type, 'AccordionGroupBlock');

    const props = centeredList.props as unknown as AccordionGroupBlockProps;
    assert.equal(props.items.length, 5);
    assert.equal(props.allowMultipleOpen, false);
    assert.equal(props.expandIcon, 'chevron');
    assert.equal(props.defaultOpenIndex, -1);

    for (const item of props.items) {
      assert.ok(item.label.length > 0);
      assert.ok(item.description.length > 0);
    }

    // The accordion supplies its own frame, so the old `mt-10` gap is padding.
    assert.deepEqual(props.layout.paddingBox, {
      mode: 'all',
      top: 40,
      right: 0,
      bottom: 0,
      left: 0,
    });
  });
});

void describe('faq split preset', () => {
  void it('is a light Section band with a bottom hairline and the page column', () => {
    const props = FAQ2_DEFAULT_PROPS;

    assert.equal(props.background, 'surface');
    assert.equal(props.borderSides, 'bottom');
    assert.equal(props.borderColor, '#e5e7eb');
    assert.equal(props.contentWidth, 'page');
    assert.equal(props.widthMode, 'fill');
  });

  void it('wraps one 50/50 collection with an intro cell and a question cell', () => {
    assert.deepEqual(
      childrenOf(splitSection).map((child) => child.type),
      ['ColumnGroupBlock']
    );

    assert.equal(splitRow.props.direction, 'row');
    assert.equal(splitRow.props.alignItems, 'start');
    assert.equal(splitRow.props.gap, 64);

    const cells = childrenOf(splitRow);
    assert.deepEqual(
      cells.map((cell) => cell.type),
      ['ColumnBlock', 'ColumnBlock']
    );
    assert.equal(childrenOf(splitFaqCell)[0]?.type, 'AccordionGroupBlock');
  });

  void it('keeps the badge as a chip and the contact card as a styled box', () => {
    const [introCell] = childrenOf(splitRow);
    assert.ok(introCell);

    const [badge, heading, description, cardNode] = childrenOf(introCell);
    assert.ok(badge && heading && description && cardNode);

    assert.equal(badge.type, 'Text');
    assert.equal(badge.props.chip, true);
    assert.equal(badge.props.content, 'FAQ');

    assert.equal(heading.props.as, 'h2');
    assert.equal(heading.props.sizePreset, 'section-title');

    assert.equal(description.props.maxWidthPx, undefined);
    assert.equal(description.props.fontSizePx, 16);

    assert.equal(cardNode.type, 'ColumnBlock');
    assert.equal(cardNode.props.backgroundColor, '#fafafa');
    assert.equal(cardNode.props.borderWidth, 1);
    assert.equal(cardNode.props.borderColor, '#e5e7eb');

    const cardChildren = childrenOf(cardNode);
    assert.deepEqual(
      cardChildren.map((child) => child.type),
      ['Text', 'Text', 'Button']
    );

    const cta = cardChildren[2];
    assert.ok(cta);
    assert.equal(cta.props.label, 'Contact Us');
    assert.equal(cta.props.action, 'link');
    assert.equal(cta.props.href, '/contact');
  });

  void it('uses the Accordion block with the split copy and no extra gap', () => {
    assert.equal(splitList.type, 'AccordionGroupBlock');

    const props = splitList.props as unknown as AccordionGroupBlockProps;
    assert.equal(props.items.length, 5);
    assert.equal(props.allowMultipleOpen, false);
    assert.equal(props.expandIcon, 'chevron');
    assert.equal(props.defaultOpenIndex, -1);
    assert.equal(props.layout.paddingBox?.top, 0);
    assert.ok((props.items[0]?.label.length ?? 0) > 0);
  });
});

void describe('faq list markup', () => {
  void it('renders a closed ARIA disclosure for every seeded question', () => {
    const markup = renderAccordion(centeredList.props);
    const items = centeredList.props.items as { label: string; description: string }[];

    assert.match(
      markup,
      /divide-y border-y border-\(--accordion-divider\) divide-\(--accordion-divider\)/
    );
    assert.match(markup, /--accordion-title:/);
    for (const item of items) {
      assert.ok(markup.includes(item.label), 'every question should render');
      assert.ok(!markup.includes(item.description), 'answers stay closed by default');
    }
    assert.equal((markup.match(/aria-expanded="false"/g) ?? []).length, items.length);
    assert.doesNotMatch(markup, /data-faq-item/);
  });

  void it('gives every accordion on a page its own panel ids', () => {
    const markup = renderToStaticMarkup(
      createElement(
        'div',
        null,
        createElement(AccordionBlock, {
          id: 'accordion-1',
          puck: publicPuck,
          ...centeredList.props,
        } as unknown as Parameters<typeof AccordionBlock>[0]),
        createElement(AccordionBlock, {
          id: 'accordion-2',
          puck: publicPuck,
          ...centeredList.props,
        } as unknown as Parameters<typeof AccordionBlock>[0])
      )
    );

    const ids = [...markup.matchAll(/aria-controls="([^"]+)"/g)].map((match) => match[1]);
    assert.equal(ids.length, 10);
    assert.equal(new Set(ids).size, 10, 'two accordions must not share panel ids');
  });
});

void describe('faq registration', () => {
  void it('registers both presets as Section bands without appearance fields', () => {
    assert.match(puckConfigSource, /FAQ1:\s*\{\s*\.\.\.sectionComponentConfig/);
    assert.match(puckConfigSource, /label:\s*'FAQ Centered'/);
    assert.match(puckConfigSource, /defaultProps:\s*FAQ1_DEFAULT_PROPS/);
    assert.match(puckConfigSource, /FAQ2:\s*\{\s*\.\.\.sectionComponentConfig/);
    assert.match(puckConfigSource, /label:\s*'FAQ Split'/);
    assert.match(puckConfigSource, /defaultProps:\s*FAQ2_DEFAULT_PROPS/);

    for (const start of [
      puckConfigSource.indexOf('FAQ1: {'),
      puckConfigSource.indexOf('FAQ2: {'),
    ]) {
      assert.ok(start > 0);
      const end = puckConfigSource.indexOf('defaultProps:', start);
      const entry = puckConfigSource.slice(start, end);
      for (const field of ['theme:', 'items: faqItemsField', 'contactCta:', 'defaultOpenIndex:']) {
        assert.ok(!entry.includes(field), `FAQ presets should not expose ${field}`);
      }
    }
  });

  void it('drops the private FAQ list blocks', () => {
    assert.doesNotMatch(blockComponentsSource, /FaqList:\s*\{/);
    assert.doesNotMatch(blockComponentsSource, /FaqItem:\s*\{/);
    assert.doesNotMatch(blockComponentsSource, /FAQ_ITEM_DEFAULT_PROPS/);
    assert.doesNotMatch(puckConfigSource, /'FaqList'|'FaqItem'/);
  });

  void it('gets its toolbar and controls from the Accordion block', () => {
    // The accordion owns the floating toolbar and the inspector repeater.
    assert.match(blockComponentsSource, /AccordionGroupBlock:\s*\{/);
    assert.match(blockComponentsSource, /accordionItemsField/);
    assert.match(blockComponentsSource, /allowMultipleOpen/);
    assert.match(blockComponentsSource, /expandIcon/);
    assert.match(blockComponentsSource, /defaultOpenIndex/);
    assert.match(
      blockComponentsSource,
      /render:\s*\(props\)\s*=>\s*<AccordionBlock \{\.\.\.props\} \/>/
    );
  });

  void it('is insertable from the Design panel, not the Block palette', () => {
    const paletteNames: string[] = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.ok(!paletteNames.includes('FAQ1'));
    assert.ok(!paletteNames.includes('FAQ2'));
    assert.ok(paletteNames.includes('AccordionGroupBlock'));

    const designCategory = /sections:\s*\{[^}]*\}/.exec(puckConfigSource);
    assert.ok(designCategory, 'the Design panel should group the section presets');
    assert.ok(designCategory[0].includes("'FAQ1'"));
    assert.ok(designCategory[0].includes("'FAQ2'"));
  });
});
