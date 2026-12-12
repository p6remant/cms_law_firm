import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { HERO_PRESET } from '@/editor-kit/blocks/hero/hero-preset';
import { HERO_SLIDER_PRESET } from '@/editor-kit/blocks/hero/hero-slider-preset';
import { BLOCK_CATEGORIES } from '@/features/editor/components/block-categories';
import { isTemplateHeroSliderProps } from '@/features/editor/utils/layout-utils';

const testDir = dirname(fileURLToPath(import.meta.url));
const cmsRootDir = resolve(testDir, '../../../..');
const puckConfigSource = readFileSync(
  resolve(cmsRootDir, 'src/features/editor/config/puck-config.tsx'),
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

const ALLOWED_HERO_TYPES = new Set([
  'Text',
  'Button',
  'CarouselBlock',
  'ColumnBlock',
  'ColumnGroupBlock',
  'ImageBoxBlock',
]);

function assertAllowedTree(node: Node): void {
  assert.ok(ALLOWED_HERO_TYPES.has(node.type), `unexpected block type ${node.type}`);
  const items = node.props.items;
  if (Array.isArray(items)) {
    for (const child of items) {
      assertAllowedTree(asNode(child));
    }
  }
}

void describe('hero presets', () => {
  void describe('Hero', () => {
    void it('is a dark Section band with narrow centred content', () => {
      assert.equal(HERO_PRESET.background, 'ink');
      assert.equal(HERO_PRESET.contentWidth, 'narrow');
      assert.equal(HERO_PRESET.contentAlign, 'center');
      assert.equal(HERO_PRESET.widthMode, 'fill');
      assert.deepEqual(HERO_PRESET.layout.paddingBox, {
        mode: 'axis',
        top: 80,
        right: 0,
        bottom: 80,
        left: 0,
      });
    });

    void it('composes only Text and Button blocks with CMS Law copy', () => {
      const children = childrenOf({ type: 'Hero', props: HERO_PRESET });
      assert.deepEqual(
        children.map((child) => child.type),
        ['Text', 'Text', 'Text', 'Button']
      );
      for (const child of children) {
        assertAllowedTree(child);
      }

      const [eyebrow, heading, subheading, cta] = children;
      assert.ok(eyebrow && heading && subheading && cta);
      assert.equal(eyebrow.props.content, 'CMS LAW PLATFORM');
      assert.match(String(heading.props.content), /Trusted counsel/i);
      assert.doesNotMatch(String(heading.props.content), /Puck Cloud/i);
      assert.equal(cta.props.label, 'Get started');
    });

    void it('registers as a Section preset under the Design hero category', () => {
      assert.match(puckConfigSource, /Hero:\s*\{\s*\.\.\.sectionComponentConfig/);
      assert.match(puckConfigSource, /defaultProps:\s*HERO_PRESET/);
      assert.match(puckConfigSource, /hero:\s*\{[\s\S]*components:\s*\[[^\]]*['"]Hero['"]/);
    });
  });

  void describe('HeroSlider', () => {
    void it('is a full-bleed dark Section wrapping a single-slide carousel', () => {
      assert.equal(HERO_SLIDER_PRESET.background, 'ink');
      assert.equal(HERO_SLIDER_PRESET.contentWidth, 'full');
      assert.equal(HERO_SLIDER_PRESET.overflow, 'hidden');

      const children = childrenOf({ type: 'HeroSlider', props: HERO_SLIDER_PRESET });
      assert.deepEqual(
        children.map((child) => child.type),
        ['CarouselBlock']
      );

      const carousel = children[0];
      assert.ok(carousel);
      assert.equal(carousel.props.perView, 1);
      assert.equal(carousel.props.autoplayMs, 5000);
      assert.equal(carousel.props.showArrows, true);
      assert.equal(carousel.props.showDots, true);
    });

    void it('seeds three Column slides with Text and Button children', () => {
      const carousel = childrenOf({ type: 'HeroSlider', props: HERO_SLIDER_PRESET })[0];
      assert.ok(carousel);
      const slides = childrenOf(carousel);
      assert.equal(slides.length, 3);

      for (const slide of slides) {
        assert.equal(slide.type, 'ColumnBlock');
        assertAllowedTree(slide);
        const slideChildren = childrenOf(slide);
        assert.deepEqual(
          slideChildren.map((child) => child.type),
          ['Text', 'Text', 'Text', 'Button']
        );
      }

      const first = slides[0];
      assert.ok(first);
      assert.match(String(first.props.backgroundImage), /^https:\/\//);
      assert.equal(first.props.overlayOpacity, 75);
    });

    void it('registers as a Section preset and keeps the template render branch', () => {
      assert.match(puckConfigSource, /HeroSlider:\s*\{\s*\.\.\.sectionComponentConfig/);
      assert.match(puckConfigSource, /defaultProps:\s*HERO_SLIDER_PRESET/);
      assert.match(puckConfigSource, /isTemplateHeroSliderProps/);
      assert.match(puckConfigSource, /TemplateNodeView/);
      assert.doesNotMatch(puckConfigSource, /HeroSliderBlock/);
      assert.match(puckConfigSource, /hero:\s*\{[\s\S]*components:\s*\[[^\]]*['"]HeroSlider['"]/);
    });

    void it('is not listed in the Blocks palette categories', () => {
      const paletteNames = BLOCK_CATEGORIES.flatMap((category) =>
        category.items.map((item) => item.name)
      );
      assert.equal(paletteNames.includes('Hero'), false);
      assert.equal(paletteNames.includes('HeroSlider'), false);
    });
  });

  void describe('template detection', () => {
    void it('recognises template-shaped HeroSlider props', () => {
      assert.equal(
        isTemplateHeroSliderProps({
          slides: [{ title: 'A', subtitle: 'B', buttonText: 'C', image: '' }],
          autoplayDurationMs: 4000,
        }),
        true
      );
    });

    void it('does not treat the Section preset as a template slider', () => {
      assert.equal(
        isTemplateHeroSliderProps(HERO_SLIDER_PRESET as unknown as Record<string, unknown>),
        false
      );
    });
  });
});
