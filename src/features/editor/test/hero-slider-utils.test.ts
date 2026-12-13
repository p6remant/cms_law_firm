import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  isLegacyDesignHeroSlider,
  migrateLegacyHeroSliderData,
} from '@/features/editor/utils/hero-slider-utils';
import { normalizeWebsiteContent } from '@/features/editor/utils/website-upsert';
import type { PuckPageData } from '@/features/editor/types';

type Node = { type: string; props: Record<string, unknown> };

function asNode(value: unknown): Node {
  assert.ok(value && typeof value === 'object');
  const node = value as Node;
  assert.equal(typeof node.type, 'string');
  return node;
}

function childrenOf(node: Node): Node[] {
  const items = node.props.items;
  assert.ok(Array.isArray(items));
  return items.map(asNode);
}

const legacyHeroSlider = {
  type: 'HeroSlider',
  props: {
    slides: [
      {
        badge: 'LEGACY',
        title: 'Legacy Slide Title',
        description: 'Legacy description.',
        ctaLabel: 'Call us',
        bgImage: 'https://cdn.example.com/hero.jpg',
      },
      {
        badge: 'SECOND',
        title: 'Second Slide',
        description: 'More copy.',
        ctaLabel: 'Learn more',
        bgImage: '',
      },
    ],
    showArrows: false,
    showDots: true,
    autoScroll: true,
    autoScrollInterval: 7000,
    scrollDirection: 'right',
    align: 'center',
    theme: 'dark',
    layout: { padding: '0px' },
  },
};

void describe('hero slider migration', () => {
  void it('detects flat Design-path HeroSlider nodes only', () => {
    assert.equal(isLegacyDesignHeroSlider(legacyHeroSlider), true);
    assert.equal(
      isLegacyDesignHeroSlider({
        type: 'HeroSlider',
        props: {
          slides: [{ title: 'T', subtitle: 'S', buttonText: 'B' }],
          autoplayDurationMs: 3000,
        },
      }),
      false
    );
    assert.equal(
      isLegacyDesignHeroSlider({
        type: 'HeroSlider',
        props: { items: [{ type: 'CarouselBlock', props: { items: [] } }] },
      }),
      false
    );
  });

  void it('rewrites flat slides into Section + Carousel + Column trees', () => {
    const page = {
      root: { props: { title: 'Site' } },
      content: [legacyHeroSlider],
    };

    const migrated = migrateLegacyHeroSliderData(page);
    const hero = asNode(migrated.content[0]);
    assert.equal(hero.type, 'HeroSlider');
    assert.equal(hero.props.background, 'ink');
    assert.equal(Array.isArray(hero.props.slides), false);

    const carousel = childrenOf(hero)[0];
    assert.ok(carousel);
    assert.equal(carousel.type, 'CarouselBlock');
    assert.equal(carousel.props.perView, 1);
    assert.equal(carousel.props.autoplayMs, 7000);
    assert.equal(carousel.props.showArrows, false);
    assert.equal(carousel.props.showDots, true);

    const slides = childrenOf(carousel);
    assert.equal(slides.length, 2);
    const firstSlide = slides[0];
    assert.ok(firstSlide);
    assert.equal(firstSlide.type, 'ColumnBlock');
    assert.equal(firstSlide.props.backgroundImage, 'https://cdn.example.com/hero.jpg');

    const firstCopy = childrenOf(firstSlide);
    assert.equal(firstCopy[0]?.props.content, 'LEGACY');
    assert.equal(firstCopy[1]?.props.content, 'Legacy Slide Title');
    assert.equal(firstCopy[3]?.props.label, 'Call us');
  });

  void it('leaves template-shaped HeroSliders untouched', () => {
    const templateNode = {
      type: 'HeroSlider',
      props: {
        slides: [
          {
            title: 'Template',
            subtitle: 'Sub',
            buttonText: 'Go',
            buttonHref: '#',
            image: '',
          },
        ],
        autoplayDurationMs: 4000,
      },
    };
    const page = { root: { props: {} }, content: [templateNode] };
    const migrated = migrateLegacyHeroSliderData(page);
    assert.deepEqual(migrated, page);
  });

  void it('runs through normalizeWebsiteContent for saved pages', () => {
    const content: PuckPageData = {
      root: { props: { title: 'Untitled' } },
      content: [legacyHeroSlider as never],
    };
    const normalized = normalizeWebsiteContent(content);
    const hero = asNode(normalized.content[0]);
    assert.equal(hero.type, 'HeroSlider');
    assert.ok(Array.isArray(hero.props.items));
    assert.equal(Array.isArray(hero.props.slides), false);
  });
});
