import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type CSSProperties, type ReactNode } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FAQ1_DEFAULT_PROPS } from '@/editor-kit/blocks/faq/faq1-preset';
import { FAQ2_DEFAULT_PROPS } from '@/editor-kit/blocks/faq/faq2-preset';
import { FaqAccordionContext } from '@/features/editor/components/faq/faq-accordion-context';
import { FaqItem } from '@/features/editor/components/faq/faq-item';
import { FaqListChrome } from '@/features/editor/components/faq/faq-list-chrome';
import { InlineTextBlock } from '@/features/editor/components/InlineTextBlock';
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
const faqListSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/faq/faq-list.tsx'),
  'utf8'
);
const indexCssSource = readFileSync(resolve(cmsRootDir, 'src/index.css'), 'utf8');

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

/** Renders nested Text blocks the way Puck would pass a slot component. */
function textSlot(nodes: Node[]): SlotComponent {
  return (({ className }: { className?: string; style?: CSSProperties }) =>
    createElement(
      'div',
      { className },
      nodes.map((node, index) =>
        createElement(InlineTextBlock, {
          key: `text-${String(index)}`,
          id: `text-${String(index)}`,
          puck: publicPuck,
          ...node.props,
        } as unknown as Parameters<typeof InlineTextBlock>[0])
      )
    )) as unknown as SlotComponent;
}

function renderItem({ id, node, openId }: { id: string; node: Node; openId?: string }): string {
  const item = createElement(FaqItem, {
    id,
    puck: publicPuck,
    question: textSlot(slotOf(node, 'question')),
    answer: textSlot(slotOf(node, 'answer')),
  } as unknown as Parameters<typeof FaqItem>[0]);

  if (openId === undefined) {
    return renderToStaticMarkup(item);
  }

  const provider = createElement(
    FaqAccordionContext.Provider,
    { value: { openId, setOpenId: () => undefined } },
    item as ReactNode
  );
  return renderToStaticMarkup(provider);
}

const centeredSection: Node = { type: 'FAQ1', props: FAQ1_DEFAULT_PROPS };
const splitSection: Node = { type: 'FAQ2', props: FAQ2_DEFAULT_PROPS };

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

  void it('seeds the question list with five inline-editable rows', () => {
    const list = childrenOf(centeredSection)[3];

    assert.ok(list);
    assert.equal(list.type, 'FaqList');
    assert.equal(list.props.separated, true);

    const rows = childrenOf(list);
    assert.equal(rows.length, 5);

    for (const row of rows) {
      assert.equal(row.type, 'FaqItem');

      const [question] = slotOf(row, 'question');
      const [answer] = slotOf(row, 'answer');
      assert.ok(question && answer);

      assert.equal(question.type, 'Text');
      assert.equal(question.props.as, 'h3');
      assert.equal(question.props.sizePreset, 'faq-question');
      assert.ok(typeof question.props.content === 'string' && question.props.content.length > 0);

      assert.equal(answer.type, 'Text');
      assert.equal(answer.props.as, 'p');
      assert.equal(answer.props.sizePreset, 'faq-answer');
      assert.ok(typeof answer.props.content === 'string' && answer.props.content.length > 0);
    }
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

    const group = childrenOf(splitSection)[0];
    assert.ok(group);
    assert.equal(group.props.direction, 'row');
    assert.equal(group.props.alignItems, 'start');
    assert.equal(group.props.gap, 64);

    const cells = childrenOf(group);
    assert.deepEqual(
      cells.map((cell) => cell.type),
      ['ColumnBlock', 'ColumnBlock']
    );

    const [, faqCell] = cells;
    assert.ok(faqCell);
    assert.equal(childrenOf(faqCell)[0]?.type, 'FaqList');
  });

  void it('keeps the badge as a chip and the contact card as a styled box', () => {
    const [introCell] = childrenOf(childrenOf(splitSection)[0] as Node);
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
});

void describe('faq row markup', () => {
  const firstRow = childrenOf(childrenOf(centeredSection)[3] as Node)[0];
  assert.ok(firstRow);

  void it('renders an ARIA disclosure with inline question and answer copy', () => {
    const markup = renderItem({ id: 'row-1', node: firstRow, openId: 'row-1' });

    assert.match(markup, /data-faq-item="row-1"/);
    assert.match(markup, /aria-expanded="true"/);
    assert.match(markup, /aria-controls="row-1-faq-answer"/);
    assert.match(markup, /role="region"/);
    assert.match(markup, /<h3/);
    assert.match(markup, /text-base font-medium/);
    assert.match(markup, /text-sm leading-relaxed/);
    assert.doesNotMatch(markup, /\shidden=""/);
  });

  void it('collapses the answer when another row owns the open slot', () => {
    const markup = renderItem({ id: 'row-1', node: firstRow, openId: 'row-2' });

    assert.match(markup, /aria-expanded="false"/);
    assert.match(markup, /\shidden=""/);
  });

  void it('keeps every answer closed without a list around it', () => {
    const markup = renderItem({ id: 'row-1', node: firstRow });

    assert.match(markup, /aria-expanded="false"/);
    assert.match(markup, /\shidden=""/);
  });

  void it('keeps the disclosure chevron interactive on the canvas', () => {
    // Puck disables pointer events on every block descendant, so the chevron
    // opts back in through the same CSS hook as the Box corner controls.
    const markup = renderItem({ id: 'row-1', node: firstRow, openId: 'row-1' });
    assert.match(markup, /data-faq-toggle="true"/);
    assert.match(indexCssSource, /\[data-puck-component\] \[data-faq-toggle='true'\]/);
  });

  void it('adds the centered list gap only when the list is separated', () => {
    const separated = renderToStaticMarkup(
      createElement(FaqListChrome, {
        separated: true,
        children: createElement('div'),
      })
    );
    assert.match(separated, /border-t border-neutral-200/);
    assert.match(separated, /mt-10/);

    const flush = renderToStaticMarkup(
      createElement(FaqListChrome, { children: createElement('div') })
    );
    assert.match(flush, /border-t border-neutral-200/);
    assert.doesNotMatch(flush, /mt-10/);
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

  void it('registers the internal row blocks but keeps them out of the palette', () => {
    assert.match(blockComponentsSource, /FaqList:\s*\{/);
    assert.match(blockComponentsSource, /FaqItem:\s*\{/);

    const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.ok(!paletteNames.includes('FaqList'));
    assert.ok(!paletteNames.includes('FaqItem'));
    assert.ok(!puckConfigSource.includes("'FaqList'"));
    assert.ok(!puckConfigSource.includes("'FaqItem'"));
  });

  void it('manages the questions from the inspector, not the canvas', () => {
    assert.match(
      blockComponentsSource,
      /renderFields:\s*\(\)\s*=>\s*\(\s*<SlotBlockListField[\s\S]*?componentType="FaqItem"[\s\S]*?summarySlot="question"[\s\S]*?\)/
    );
    assert.ok(!faqListSource.includes('Add question'));
  });

  void it('is insertable from the Block palette instead of the Design panel', () => {
    const sections = BLOCK_CATEGORIES.find((category) => category.id === 'sections');

    assert.ok(sections, 'the Block palette should have a Sections group');
    assert.deepEqual(
      sections.items.map((item) => [item.name, item.label]),
      [
        ['Feature1', 'Features Grid'],
        ['Feature2', 'Features Split'],
        ['FAQ1', 'FAQ Centered'],
        ['FAQ2', 'FAQ Split'],
      ]
    );

    // Both FAQ presets left the Design (prebuilt templates) panel.
    const designCategory = /sections:\s*\{[^}]*\}/.exec(puckConfigSource);
    assert.ok(designCategory);
    assert.ok(!designCategory[0].includes("'FAQ1'"));
    assert.ok(!designCategory[0].includes("'FAQ2'"));
  });
});
