import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { NAVBAR_DEFAULT_PROPS } from '@/editor-kit/blocks/navbar/navbar-preset';
import { COLUMN_BOX_DEFAULT_ITEMS } from '@/editor-kit/blocks/column/box-defaults';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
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

const navbarSection: Node = { type: 'SectionBlock', props: NAVBAR_DEFAULT_PROPS };

void describe('navbar preset', () => {
  void it('is a sticky Section that stays visible while scrolling', () => {
    const props = NAVBAR_DEFAULT_PROPS;
    assert.equal(props.position, 'sticky');
    assert.equal(props.insetTop, 0);
    assert.equal(props.zIndex, 50);
    assert.equal(props.widthMode, 'fill');
    assert.equal(props.borderWidth, 1);
  });

  void it('composes a Column collection of three Boxes', () => {
    const column = asNode(childrenOf(navbarSection)[0]);

    assert.equal(column.type, 'ColumnGroupBlock');
    assert.equal(column.props.justify, 'between');
    assert.equal(column.props.alignItems, 'center');
    assert.equal(column.props.direction, 'row');

    const boxes = childrenOf(column);
    assert.equal(boxes.length, 3);
    // Sized cells, not fit-to-content: a hugged cell leaves no room for the
    // alignment options to move the block in the editor or the published page.
    for (const box of boxes) {
      assert.equal(box.type, 'ColumnBlock');
      const layout = box.props.layout as Record<string, unknown>;
      assert.notEqual(layout.fitContent, true, 'navbar cells keep their own width');
    }

    const sideWidths = [boxes[0], boxes[2]].map((box) => {
      const layout = (box?.props.layout ?? {}) as Record<string, unknown>;
      return layout.widthPercent;
    });
    assert.deepEqual(sideWidths, [20, 20]);

    const centreLayout = (boxes[1]?.props.layout ?? {}) as Record<string, unknown>;
    assert.equal(centreLayout.grow, true, 'the centre cell takes the leftover width');
  });

  void it('aligns the three cells to the left, centre and right', () => {
    const boxes = childrenOf(asNode(childrenOf(navbarSection)[0]));

    assert.deepEqual(
      boxes.map((box) => [box.props.horizontalAlign, box.props.verticalAlign]),
      [
        ['start', 'center'],
        ['center', 'center'],
        ['end', 'center'],
      ]
    );
  });

  void it('puts the logo, navigation links and a call to action in the boxes', () => {
    const boxes = childrenOf(asNode(childrenOf(navbarSection)[0]));

    assert.deepEqual(
      boxes.map((box) => childrenOf(box)[0]?.type),
      ['LogoBlock', 'NavLinksBlock', 'Button']
    );
  });

  void it('links the logo and the call to action', () => {
    const boxes = childrenOf(asNode(childrenOf(navbarSection)[0]));
    const logo = asNode(childrenOf(boxes[0] ?? { type: '', props: {} })[0]);
    const button = asNode(childrenOf(boxes[2] ?? { type: '', props: {} })[0]);

    assert.equal(logo.props.href, '/');
    assert.equal(logo.props.imageUrl, '');
    assert.equal(button.props.action, 'link');
    assert.equal(button.props.href, '/contact');
  });

  void it('gives the links an accessible landmark name', () => {
    const boxes = childrenOf(asNode(childrenOf(navbarSection)[0]));
    const links = asNode(childrenOf(boxes[1] ?? { type: '', props: {} })[0]);

    assert.equal(links.props.ariaLabel, 'Primary');
  });
});

void describe('column defaults', () => {
  void it('drops in with a single Box', () => {
    assert.equal(COLUMN_BOX_DEFAULT_ITEMS.length, 1);
    assert.equal(asNode(COLUMN_BOX_DEFAULT_ITEMS[0]).type, 'ColumnBlock');
  });

  void it('makes new boxes share the row equally', () => {
    const layout = asNode(COLUMN_BOX_DEFAULT_ITEMS[0]).props.layout as Record<string, unknown>;
    assert.equal(layout.grow, true);
    assert.notEqual(layout.fitContent, true);
  });

  void it('wires those defaults into the registered components', () => {
    assert.match(blockComponentsSource, /ColumnGroupBlock:\s*\{/);
    assert.match(blockComponentsSource, /items:\s*COLUMN_BOX_DEFAULT_ITEMS/);
    assert.match(blockComponentsSource, /layout:\s*\{\s*\.\.\.GROWING_BOX_LAYOUT\s*\}/);
  });
});

void describe('navbar registration', () => {
  void it('registers Navbar as a Section preset and keeps the legacy block', () => {
    assert.match(blockComponentsSource, /Navbar:\s*\{/);
    assert.match(blockComponentsSource, /\.\.\.sectionComponentConfig/);
    assert.match(blockComponentsSource, /defaultProps:\s*NAVBAR_DEFAULT_PROPS/);
    assert.match(blockComponentsSource, /label:\s*'Navbar \(legacy\)'/);
  });

  void it('leaves the anchor input to a plain Section', () => {
    assert.match(blockComponentsSource, /key !== 'anchorId'/);
    assert.match(blockComponentsSource, /fields:\s*navbarFields/);
  });

  void it('registers a Logo block with image, text and link fields', () => {
    const logoStart = blockComponentsSource.indexOf('LogoBlock: {');
    assert.ok(logoStart > -1, 'LogoBlock should be registered');
    const logoSection = blockComponentsSource.slice(logoStart, logoStart + 1600);
    for (const field of ['text:', 'imageUrl:', 'alt:', 'href:', 'target:', 'heightPx:']) {
      assert.ok(logoSection.includes(field), `Logo should expose ${field}`);
    }
  });
});
