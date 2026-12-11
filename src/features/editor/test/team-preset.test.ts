import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import type { PuckContext } from '@puckeditor/core';
import { TEAM_DEFAULT_PROPS } from '@/editor-kit/blocks/team/team1-preset';
import { TEAM_MEMBER_DEFAULT_PROPS } from '@/editor-kit/blocks/team/team-member-preset';
import { TeamMember } from '@/features/editor/components/team/team-member';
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

const teamSection: Node = { type: 'TeamSection', props: TEAM_DEFAULT_PROPS };

void describe('team preset', () => {
  void it('is a light Section band with a bottom hairline and the page column', () => {
    const props = TEAM_DEFAULT_PROPS;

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

  void it('uses the eyebrow and section-title scales for the header', () => {
    const [eyebrow, title, description] = childrenOf(teamSection);

    assert.ok(eyebrow && title && description);

    assert.equal(eyebrow.props.sizePreset, 'eyebrow');
    assert.equal(eyebrow.props.textTransform, 'uppercase');
    assert.equal(eyebrow.props.letterSpacingPx, 1);

    assert.equal(title.props.as, 'h2');
    assert.equal(title.props.sizePreset, 'section-title');

    assert.equal(description.props.fontSizePx, 16);
    assert.equal(description.props.lineHeight, 1.625);
    assert.equal(description.props.maxWidthPx, 672);
  });

  void it('seeds four carousel cards with inline-editable copy', () => {
    const roster = childrenOf(teamSection)[3];

    assert.ok(roster);
    assert.equal(roster.type, 'TeamRoster');

    const cards = childrenOf(roster);
    assert.equal(cards.length, 4);

    for (const card of cards) {
      assert.equal(card.type, 'TeamMember');
      assert.ok(typeof card.props.imageUrl === 'string' && card.props.imageUrl.length > 0);
      assert.ok(typeof card.props.alt === 'string' && card.props.alt.length > 0);

      const [name] = slotOf(card, 'name');
      const [role] = slotOf(card, 'role');
      const [bio] = slotOf(card, 'bio');
      assert.ok(name && role && bio);

      assert.equal(name.type, 'Text');
      assert.equal(name.props.as, 'h3');
      assert.equal(name.props.sizePreset, 'card-title');

      assert.equal(role.type, 'Text');
      assert.equal(role.props.fontSizePx, 12);

      assert.equal(bio.type, 'Text');
      assert.equal(bio.props.fontSizePx, 14);
      assert.equal(bio.props.lineHeight, 1.625);
    }
  });

  void it('renders one card with the carousel width classes and square photo', () => {
    const card = childrenOf(childrenOf(teamSection)[3] as Node)[0];
    assert.ok(card);

    const markup = renderToStaticMarkup(
      createElement(TeamMember, {
        id: 'member-1',
        puck: publicPuck,
        imageUrl: 'https://example.com/portrait.jpg',
        alt: 'Portrait',
        name: () => createElement('h3', null, 'Eleanor Vance'),
        role: () => createElement('p', null, 'Managing Partner'),
        bio: () => createElement('p', null, 'Bio copy'),
      } as unknown as Parameters<typeof TeamMember>[0])
    );

    assert.match(markup, /snap-start/);
    assert.match(markup, /lg:w-\[calc\(\(100%_-_3rem\)\/3\)\]/);
    assert.match(markup, /aspect-square/);
    assert.match(markup, /<h3>Eleanor Vance<\/h3>/);
  });

  void it('keeps the arrows and dots interactive on the canvas', () => {
    const source = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/team/team-roster.tsx'),
      'utf8'
    );

    assert.match(source, /data-team-carousel-control="true"/);
    assert.match(source, /aria-label="Previous team members"/);
    assert.match(source, /aria-label={`Go to team page/);
    assert.match(indexCssSource, /\[data-puck-component\] \[data-team-carousel-control='true'\]/);
  });

  void it('keeps the track scrollable but hides its scrollbar', () => {
    const source = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/team/team-roster.tsx'),
      'utf8'
    );

    // Native overflow stays (wheel, keyboard, arrows) so only the bar is hidden.
    assert.match(source, /overflow-x-auto cms-scrollbar-hidden/);
    assert.match(indexCssSource, /\.cms-scrollbar-hidden \{[^}]*scrollbar-width: none/);
    assert.match(indexCssSource, /\.cms-scrollbar-hidden::-webkit-scrollbar \{[^}]*display: none/);
  });
});

/** Source of one top-level `blockComponents` entry, from its key to `},`. */
function blockEntry(name: string): string {
  const start = blockComponentsSource.indexOf(`  ${name}: {`);
  assert.ok(start >= 0, `${name} should be registered`);
  const end = blockComponentsSource.indexOf('\n  },', start);
  assert.ok(end > start, `${name} entry should be a closed object`);
  return blockComponentsSource.slice(start, end);
}

void describe('team registration', () => {
  void it('registers the preset as a Section band without appearance fields', () => {
    assert.match(puckConfigSource, /TeamSection:\s*\{\s*\.\.\.sectionComponentConfig/);
    assert.match(puckConfigSource, /label:\s*'Team'/);
    assert.match(puckConfigSource, /defaultProps:\s*TEAM_DEFAULT_PROPS/);

    const start = puckConfigSource.indexOf('TeamSection: {');
    const end = puckConfigSource.indexOf('defaultProps:', start);
    const entry = puckConfigSource.slice(start, end);
    for (const field of ['theme:', 'members:', 'cardsPerView:', 'imageShape:']) {
      assert.ok(!entry.includes(field), `Team should not expose ${field}`);
    }
  });

  void it('registers the internal roster and card blocks but keeps them out of the palette', () => {
    assert.match(blockComponentsSource, /TeamRoster:\s*\{/);
    assert.match(blockComponentsSource, /TeamMember:\s*\{/);

    const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.ok(!paletteNames.includes('TeamRoster'));
    assert.ok(!paletteNames.includes('TeamMember'));
    assert.ok(!puckConfigSource.includes("'TeamRoster'"));
    assert.ok(!puckConfigSource.includes("'TeamMember'"));
  });

  void it('manages the members from the inspector, not the canvas', () => {
    assert.match(
      blockComponentsSource,
      /renderFields:\s*\(\)\s*=>\s*\(\s*<SlotBlockListField[\s\S]*?componentType="TeamMember"[\s\S]*?summarySlot="name"[\s\S]*?\)/
    );
  });

  void it('marks the roster and the card inline so Puck keeps their real elements in the track', () => {
    // Puck wraps a non-inline component in its own `div`. The card's widths are
    // percentages of the track, so without this the wrapper became the flex
    // item and every card collapsed to a quarter of the width.
    for (const name of ['TeamRoster', 'TeamMember']) {
      assert.match(blockEntry(name), /inline:\s*true/, `${name} must be an inline component`);
    }
  });

  void it('attaches the drag ref to the real roster and card elements', () => {
    const memberSource = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/team/team-member.tsx'),
      'utf8'
    );
    const rosterSource = readFileSync(
      resolve(cmsRootDir, 'src/features/editor/components/team/team-roster.tsx'),
      'utf8'
    );

    // Inline components are rendered as their own root, so they have to pass
    // Puck's drag ref through or the block cannot be selected on the canvas.
    assert.match(memberSource, /dragRef=\{puck\.dragRef\}/);
    assert.match(rosterSource, /ref=\{puck\.dragRef \?\? undefined\}/);
  });

  void it('stays in the Design panel instead of the Block palette', () => {
    const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
      category.items.map((item) => item.name)
    );
    assert.ok(!paletteNames.includes('TeamSection'));

    const designCategory = /sections:\s*\{[^}]*\}/.exec(puckConfigSource);
    assert.ok(designCategory, 'the Design panel should still group these presets');
    assert.ok(designCategory[0].includes("'TeamSection'"));
  });

  void it('defaults a new card to a portrait media field and empty copy seeds', () => {
    assert.equal(TEAM_MEMBER_DEFAULT_PROPS.imageUrl, '');
    assert.equal(TEAM_MEMBER_DEFAULT_PROPS.alt, '');
    assert.ok(Array.isArray(TEAM_MEMBER_DEFAULT_PROPS.name));
    assert.ok(Array.isArray(TEAM_MEMBER_DEFAULT_PROPS.role));
    assert.ok(Array.isArray(TEAM_MEMBER_DEFAULT_PROPS.bio));
  });
});
