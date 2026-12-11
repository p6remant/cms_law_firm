import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FEATURE1_DEFAULT_PROPS } from '@/editor-kit/blocks/feature/feature1-preset';
import { InlineTextBlock } from '@/features/editor/components/InlineTextBlock';
import { FeatureCard } from '@/features/editor/components/feature/feature-card';
import { FeatureCards } from '@/features/editor/components/feature/feature-cards';
import { BLOCK_CATEGORIES } from '@/features/editor/components/block-categories';
import type { LayoutFieldProps } from '@/features/editor/types';
import { FEATURE_ICON_NAMES } from '@/features/editor/utils/feature-utils';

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
const featureCardsSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/feature/feature-cards.tsx'),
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

function childAt(index: number): Node {
  const child = childrenOf(featureSection)[index];
  assert.ok(child, `expected preset child ${String(index)}`);
  return child;
}

const featureSection: Node = { type: 'Feature1', props: FEATURE1_DEFAULT_PROPS };

const publicPuck = {
  isEditing: false,
  dragRef: null,
  metadata: {},
  renderDropZone: () => null,
} as unknown as PuckContext;

/** Renders nested Text bullets the way Puck would pass a slot component. */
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

void describe('features grid preset', () => {
  void it('is a Section band with a bottom hairline and the page column', () => {
    const props = FEATURE1_DEFAULT_PROPS;

    assert.equal(props.background, 'surface');
    assert.equal(props.borderWidth, 1);
    assert.equal(props.borderSides, 'bottom');
    assert.equal(props.borderColor, '#e5e7eb');
    assert.equal(props.contentWidth, 'page');
    assert.equal(props.widthMode, 'fill');

    const padding = props.layout.paddingBox;
    assert.deepEqual(padding, { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 });
  });

  void it('keeps the header blocks and one card grid in order', () => {
    const children = childrenOf(featureSection);

    assert.deepEqual(
      children.map((child) => child.type),
      ['Text', 'Text', 'Text', 'FeatureCards']
    );
  });

  void it('styles the eyebrow as an uppercase label', () => {
    const eyebrow = childAt(0);

    assert.equal(eyebrow.props.content, 'Capabilities');
    assert.equal(eyebrow.props.textTransform, 'uppercase');
    assert.equal(eyebrow.props.fontSizePx, 12);
    assert.equal(eyebrow.props.fontWeight, 500);
    assert.equal(eyebrow.props.maxWidthPx, 768);
  });

  void it('uses the responsive section-title scale for the inline title', () => {
    const heading = childAt(1);

    assert.equal(heading.props.as, 'h2');
    assert.equal(heading.props.sizePreset, 'section-title');
    assert.equal(heading.props.maxWidthPx, 768);
  });

  void it('limits the description measure', () => {
    const description = childAt(2);

    assert.equal(description.props.fontSizePx, 16);
    assert.equal(description.props.maxWidthPx, 672);
    assert.equal(description.props.lineHeight, 1.625);
  });

  void it('seeds six feature cards with inline text blocks', () => {
    const cards = childAt(3);
    const items = childrenOf(cards);

    assert.equal(items.length, 6);

    for (const item of items) {
      assert.equal(item.type, 'FeatureCard');
      assert.ok(FEATURE_ICON_NAMES.includes(item.props.icon as never));

      const text = childrenOf(item);
      assert.deepEqual(
        text.map((child) => child.type),
        ['Text', 'Text']
      );

      const title = text[0];
      const description = text[1];
      assert.ok(title);
      assert.ok(description);
      assert.equal(title.props.as, 'h3');
      assert.equal(title.props.sizePreset, 'card-title');
      assert.ok(typeof title.props.content === 'string' && title.props.content.trim().length > 0);

      assert.equal(description.props.as, 'p');
      assert.equal(description.props.sizePreset, 'card-body');
      assert.ok(
        typeof description.props.content === 'string' && description.props.content.trim().length > 0
      );
    }
  });

  void it('only exposes the card list as inspector data', () => {
    const cards = childAt(3);

    // The grid block owns a single prop: its slot of cards.
    assert.deepEqual(Object.keys(cards.props), ['items']);
  });
});

const TEST_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

void describe('features grid markup', () => {
  void it('renders the title as a semantic h2 with the section scale', () => {
    const markup = renderToStaticMarkup(
      createElement(InlineTextBlock, {
        id: 'title-1',
        puck: publicPuck,
        content: 'Built for clarity',
        as: 'h2',
        sizePreset: 'section-title',
        size: 'base',
        align: 'left',
        layout: TEST_LAYOUT,
      } as unknown as Parameters<typeof InlineTextBlock>[0])
    );

    assert.match(markup, /<h2/);
    assert.match(markup, /text-2xl/);
    assert.match(markup, /lg:text-4xl/);
    // The preset scale owns the size, so no fixed 16px font-size is written.
    assert.doesNotMatch(markup, /font-size:16px/);
  });

  void it('renders each card as an article with inline card text', () => {
    const card = childAt(3);
    const firstCard = childrenOf(card)[0];
    assert.ok(firstCard);

    const markup = renderToStaticMarkup(
      createElement(FeatureCard, {
        id: 'card-1',
        puck: publicPuck,
        icon: firstCard.props.icon,
        items: textSlot(childrenOf(firstCard)),
      } as unknown as Parameters<typeof FeatureCard>[0])
    );

    assert.match(markup, /<article/);
    assert.match(markup, /bg-neutral-50/);
    assert.match(markup, /<h3/);
    assert.match(markup, /text-base font-semibold/);
    assert.match(markup, /text-sm leading-relaxed/);
    assert.match(markup, /Dedicated Oversight/);
  });

  void it('renders the six cards in the three-column grid', () => {
    const cardNodes = childrenOf(childAt(3));

    const CardsSlot = (({ className }: { className?: string; style?: CSSProperties }) =>
      createElement(
        'div',
        { className },
        cardNodes.map((node, index) =>
          createElement(FeatureCard, {
            key: `card-${String(index)}`,
            id: `card-${String(index)}`,
            puck: publicPuck,
            icon: node.props.icon,
            items: textSlot(childrenOf(node)),
          } as unknown as Parameters<typeof FeatureCard>[0])
        )
      )) as unknown as SlotComponent;

    const markup = renderToStaticMarkup(
      createElement(FeatureCards, {
        id: 'cards-1',
        puck: publicPuck,
        items: CardsSlot,
      } as unknown as Parameters<typeof FeatureCards>[0])
    );

    assert.match(markup, /grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3/);
    assert.equal((markup.match(/<article/g) ?? []).length, 6);
    assert.match(markup, /Dedicated Oversight/);
  });
});

void describe('features grid registration', () => {
  void it('registers Feature1 as a Section preset without appearance fields', () => {
    assert.match(puckConfigSource, /Feature1:\s*\{\s*\.\.\.sectionComponentConfig/);
    assert.match(puckConfigSource, /label:\s*'Features Grid'/);
    assert.match(puckConfigSource, /defaultProps:\s*FEATURE1_DEFAULT_PROPS/);

    const start = puckConfigSource.indexOf('Feature1: {');
    const end = puckConfigSource.indexOf('Feature2: {', start);
    const entry = puckConfigSource.slice(start, end);
    for (const field of [
      'theme:',
      'columns:',
      'cardMode:',
      'eyebrow:',
      'items: featureItemsField',
    ]) {
      assert.ok(!entry.includes(field), `Features Grid should not expose ${field}`);
    }
  });

  void it('registers the internal card blocks but keeps them out of the palette', () => {
    assert.match(blockComponentsSource, /FeatureCards:\s*\{/);
    assert.match(blockComponentsSource, /FeatureCard:\s*\{/);
    assert.match(blockComponentsSource, /items:\s*\{ type: 'slot', label: 'Cards'/);

    const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.ok(!paletteNames.includes('FeatureCards'));
    assert.ok(!paletteNames.includes('FeatureCard'));
    assert.ok(!puckConfigSource.includes("'FeatureCards'"));
    assert.ok(!puckConfigSource.includes("'FeatureCard'"));
  });

  void it('manages the cards from the inspector, not the canvas', () => {
    // The grid renders only the slot; adding cards is an inspector action.
    assert.match(
      blockComponentsSource,
      /renderFields:\s*\(\)\s*=>\s*\(\s*<SlotBlockListField[\s\S]*?componentType="FeatureCard"[\s\S]*?\)/
    );
    assert.ok(!featureCardsSource.includes('Add card'));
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
    // The feature presets no longer live in the Design (prebuilt templates) panel.
    const designCategory = /sections:\s*\{[^}]*\}/.exec(puckConfigSource);
    assert.ok(designCategory);
    assert.ok(!designCategory[0].includes("'Feature1'"));
  });

  void it('leaves the Text size to the preset scale instead of a pinned default', () => {
    const start = puckConfigSource.indexOf('  Text: {');
    const end = puckConfigSource.indexOf('  RichText: {', start);
    assert.ok(start !== -1 && end > start);

    // Puck merges component defaults into props at render time, so a pinned
    // 16px default would silently defeat `sizePreset` on the canvas.
    assert.ok(!puckConfigSource.slice(start, end).includes('fontSizePx: 16'));
  });
});
