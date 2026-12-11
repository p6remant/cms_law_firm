import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement, type CSSProperties } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FEATURE2_DEFAULT_PROPS } from '@/editor-kit/blocks/feature/feature2-preset';
import { InlineTextBlock } from '@/features/editor/components/InlineTextBlock';
import { FeatureHighlight } from '@/features/editor/components/feature/feature-highlight';
import { FeatureHighlightList } from '@/features/editor/components/feature/feature-highlight-list';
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
const featureHighlightListSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/components/feature/feature-highlight-list.tsx'),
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

const featureSection: Node = { type: 'Feature2', props: FEATURE2_DEFAULT_PROPS };

function sectionChildAt(index: number): Node {
  const child = childrenOf(featureSection)[index];
  assert.ok(child, `expected preset child ${String(index)}`);
  return child;
}

/** The preset's single Column collection. */
function splitGroup(): Node {
  return sectionChildAt(0);
}

/** The copy cell and the media cell of the split. */
function splitCells(): [Node, Node] {
  const cells = childrenOf(splitGroup());
  const [copyCell, mediaCell] = cells;
  assert.ok(copyCell && mediaCell, 'the split should have two cells');
  return [copyCell, mediaCell];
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

void describe('features split preset', () => {
  void it('is a light Section band with a bottom hairline and the page column', () => {
    const props = FEATURE2_DEFAULT_PROPS;

    assert.equal(props.background, 'surface');
    assert.equal(props.borderWidth, 1);
    assert.equal(props.borderSides, 'bottom');
    assert.equal(props.borderColor, '#e5e7eb');
    assert.equal(props.contentWidth, 'page');
    assert.equal(props.widthMode, 'fill');

    assert.deepEqual(props.layout.paddingBox, {
      mode: 'axis',
      top: 64,
      right: 0,
      bottom: 64,
      left: 0,
    });
  });

  void it('wraps one Column collection with a copy cell and a media cell', () => {
    assert.deepEqual(
      childrenOf(featureSection).map((child) => child.type),
      ['ColumnGroupBlock']
    );

    const group = splitGroup();
    assert.equal(group.props.direction, 'row');
    assert.equal(group.props.alignItems, 'center');
    assert.equal(group.props.gap, 64);

    const cells = childrenOf(group);
    assert.deepEqual(
      cells.map((cell) => cell.type),
      ['ColumnBlock', 'ColumnBlock']
    );
    // The image column is fixed to the right.
    assert.equal(childrenOf(cells[1] as Node)[0]?.type, 'ImageBoxBlock');
  });

  void it('renders the badge as a chip instead of a full-width line', () => {
    const [copyCell] = splitCells();
    const badge = childrenOf(copyCell)[0];

    assert.ok(badge);
    assert.equal(badge.type, 'Text');
    assert.equal(badge.props.content, 'Platform Overview');
    assert.equal(badge.props.chip, true);
    assert.equal(badge.props.fontSizePx, 12);
    assert.equal(badge.props.fontWeight, 500);
  });

  void it('uses the responsive section-title scale for the inline heading', () => {
    const [copyCell] = splitCells();
    const heading = childrenOf(copyCell)[1];

    assert.ok(heading);
    assert.equal(heading.props.as, 'h2');
    assert.equal(heading.props.sizePreset, 'section-title');
    assert.equal(heading.props.color, '#000000');
  });

  void it('limits the description measure', () => {
    const [copyCell] = splitCells();
    const description = childrenOf(copyCell)[2];

    assert.ok(description);
    assert.equal(description.props.fontSizePx, 16);
    assert.equal(description.props.maxWidthPx, 672);
    assert.equal(description.props.lineHeight, 1.625);
  });

  void it('seeds three feature rows with inline text blocks', () => {
    const [copyCell] = splitCells();
    const list = childrenOf(copyCell)[3];

    assert.ok(list);
    assert.equal(list.type, 'FeatureHighlightList');

    const rows = childrenOf(list);
    assert.equal(rows.length, 3);

    for (const row of rows) {
      assert.equal(row.type, 'FeatureHighlight');
      assert.ok(FEATURE_ICON_NAMES.includes(row.props.icon as never));

      const text = childrenOf(row);
      assert.deepEqual(
        text.map((child) => child.type),
        ['Text', 'Text']
      );

      const title = text[0];
      const description = text[1];
      assert.ok(title);
      assert.ok(description);
      assert.equal(title.props.as, 'h3');
      assert.equal(title.props.sizePreset, 'feature-row-title');
      assert.ok(typeof title.props.content === 'string' && title.props.content.trim().length > 0);

      assert.equal(description.props.as, 'p');
      assert.equal(description.props.sizePreset, 'feature-row-body');
      assert.ok(
        typeof description.props.content === 'string' && description.props.content.trim().length > 0
      );
    }
  });

  void it('closes the copy cell with a real Button block', () => {
    const [copyCell] = splitCells();
    const cta = childrenOf(copyCell)[4];

    assert.ok(cta);
    assert.equal(cta.type, 'Button');
    assert.equal(cta.props.label, 'Learn More');
    assert.equal(cta.props.action, 'link');
    assert.equal(cta.props.href, '/services');
  });

  void it('seeds the media cell with a 4:3 image', () => {
    const [, mediaCell] = splitCells();
    const image = childrenOf(mediaCell)[0];

    assert.ok(image);
    assert.equal(image.props.aspectRatio, '4/3');
    assert.match(String(image.props.imageUrl), /^https:\/\//);
  });

  void it('only exposes slots on the container blocks', () => {
    const group = splitGroup();
    // The Column collection owns its cells plus row spacing settings.
    assert.ok(Array.isArray(group.props.items));

    const [copyCell] = splitCells();
    const list = childrenOf(copyCell)[3];
    assert.ok(list);
    assert.deepEqual(Object.keys(list.props), ['items']);
  });
});

const TEST_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

void describe('features split markup', () => {
  void it('renders the badge as a bordered, hugging chip', () => {
    const markup = renderToStaticMarkup(
      createElement(InlineTextBlock, {
        id: 'badge-1',
        puck: publicPuck,
        content: 'Platform Overview',
        as: 'p',
        chip: true,
        size: 'sm',
        fontSizePx: 12,
        align: 'left',
        layout: TEST_LAYOUT,
      } as unknown as Parameters<typeof InlineTextBlock>[0])
    );

    assert.match(markup, /inline-flex/);
    assert.match(markup, /w-fit/);
    assert.match(markup, /border-neutral-200/);
    assert.match(markup, /Platform Overview/);
    // A chip never stretches to the block width.
    assert.doesNotMatch(markup, /block w-full/);
  });

  void it('renders each row with its icon and inline copy', () => {
    const [copyCell] = splitCells();
    const list = childrenOf(copyCell)[3];
    assert.ok(list);
    const firstRow = childrenOf(list)[0];
    assert.ok(firstRow);

    const markup = renderToStaticMarkup(
      createElement(FeatureHighlight, {
        id: 'row-1',
        puck: publicPuck,
        icon: firstRow.props.icon,
        items: textSlot(childrenOf(firstRow)),
      } as unknown as Parameters<typeof FeatureHighlight>[0])
    );

    assert.match(markup, /flex items-start gap-4/);
    assert.match(markup, /bg-neutral-100/);
    assert.match(markup, /<h3/);
    assert.match(markup, /text-base font-semibold/);
    assert.match(markup, /text-sm leading-relaxed/);
    assert.match(markup, /Focused Intake/);
  });

  void it('renders the three rows in the list rhythm', () => {
    const [copyCell] = splitCells();
    const list = childrenOf(copyCell)[3];
    assert.ok(list);
    const rowNodes = childrenOf(list);

    const RowsSlot = (({ className }: { className?: string; style?: CSSProperties }) =>
      createElement(
        'div',
        { className },
        rowNodes.map((node, index) =>
          createElement(FeatureHighlight, {
            key: `row-${String(index)}`,
            id: `row-${String(index)}`,
            puck: publicPuck,
            icon: node.props.icon,
            items: textSlot(childrenOf(node)),
          } as unknown as Parameters<typeof FeatureHighlight>[0])
        )
      )) as unknown as SlotComponent;

    const markup = renderToStaticMarkup(
      createElement(FeatureHighlightList, {
        id: 'rows-1',
        puck: publicPuck,
        items: RowsSlot,
      } as unknown as Parameters<typeof FeatureHighlightList>[0])
    );

    assert.match(markup, /mt-8 flex flex-col gap-5/);
    assert.equal((markup.match(/<h3/g) ?? []).length, 3);
    assert.match(markup, /Focused Intake/);
    assert.match(markup, /Cross-Region Alignment/);
  });
});

void describe('features split registration', () => {
  void it('registers Feature2 as a Section preset without appearance fields', () => {
    assert.match(puckConfigSource, /Feature2:\s*\{\s*\.\.\.sectionComponentConfig/);
    assert.match(puckConfigSource, /label:\s*'Features Split'/);
    assert.match(puckConfigSource, /defaultProps:\s*FEATURE2_DEFAULT_PROPS/);

    const start = puckConfigSource.indexOf('Feature2: {');
    const end = puckConfigSource.indexOf('Contact1: {', start);
    const entry = puckConfigSource.slice(start, end);
    for (const field of [
      'theme:',
      'mediaPosition:',
      'imageUrl:',
      'items: featureItemsField',
      'ctaButton:',
    ]) {
      assert.ok(!entry.includes(field), `Features Split should not expose ${field}`);
    }
  });

  void it('registers the internal row blocks but keeps them out of the palette', () => {
    assert.match(blockComponentsSource, /FeatureHighlightList:\s*\{/);
    assert.match(blockComponentsSource, /FeatureHighlight:\s*\{/);

    const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.ok(!paletteNames.includes('FeatureHighlightList'));
    assert.ok(!paletteNames.includes('FeatureHighlight'));
    assert.ok(!puckConfigSource.includes("'FeatureHighlightList'"));
    assert.ok(!puckConfigSource.includes("'FeatureHighlight'"));
  });

  void it('manages the rows from the inspector, not the canvas', () => {
    assert.match(
      blockComponentsSource,
      /renderFields:\s*\(\)\s*=>\s*\(\s*<SlotBlockListField[\s\S]*?componentType="FeatureHighlight"[\s\S]*?\)/
    );
    assert.ok(!featureHighlightListSource.includes('Add row'));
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
    // The split no longer lives in the Design (prebuilt templates) panel.
    const designCategory = /sections:\s*\{[^}]*\}/.exec(puckConfigSource);
    assert.ok(designCategory);
    assert.ok(!designCategory[0].includes("'Feature2'"));
  });
});
