import type {
  ButtonProps,
  CarouselBlockProps,
  ColumnBlockProps,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { boxDefaults } from '@/editor-kit/blocks/column/box-defaults';

const BASE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'center',
};

const SLIDE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'axis', top: 96, right: 24, bottom: 96, left: 24 },
  widthPercent: 100,
  align: 'center',
};

export type HeroSlideSeed = {
  badge: string;
  title: string;
  description: string;
  ctaLabel: string;
  /** Absolute http(s) background URL; blank leaves a dark slide surface. */
  bgImage?: string;
  href?: string;
};

function badgeProps(content: string): TextProps {
  return {
    content,
    as: 'p',
    align: 'center',
    size: 'sm',
    sizePreset: 'eyebrow',
    textTransform: 'uppercase',
    letterSpacingPx: 1.5,
    color: '#e2e8f0',
    maxWidthPx: 768,
    layout: {
      ...BASE_LAYOUT,
      paddingBox: { mode: 'all', top: 0, right: 0, bottom: 16, left: 0 },
    },
  };
}

function titleProps(content: string): TextProps {
  return {
    content,
    as: 'h1',
    align: 'center',
    size: 'lg',
    fontSizePx: 48,
    fontWeight: 700,
    lineHeight: 1.15,
    color: '#ffffff',
    maxWidthPx: 768,
    layout: BASE_LAYOUT,
  };
}

function descriptionProps(content: string): TextProps {
  return {
    content,
    as: 'p',
    align: 'center',
    size: 'base',
    fontSizePx: 16,
    lineHeight: 1.625,
    color: '#cbd5e1',
    maxWidthPx: 672,
    layout: {
      ...BASE_LAYOUT,
      paddingBox: { mode: 'all', top: 16, right: 0, bottom: 28, left: 0 },
    },
  };
}

function ctaProps(label: string, href = '#contact'): ButtonProps {
  return {
    label,
    icon: '',
    iconPosition: 'end',
    variant: 'solid',
    color: 'secondary',
    size: 'md',
    borderRadius: 'none',
    align: 'center',
    action: 'link',
    href,
    target: '_self',
    anchorId: '',
    layout: {
      ...BASE_LAYOUT,
      fitContent: true,
    },
  };
}

/**
 * One full-bleed hero slide: a Box with optional background image and overlay,
 * holding eyebrow / title / description Text blocks plus a Button CTA.
 */
export function createHeroSlideNode(seed: HeroSlideSeed): {
  type: 'ColumnBlock';
  props: ColumnBlockProps;
} {
  const bgImage = typeof seed.bgImage === 'string' ? seed.bgImage.trim() : '';
  const props: ColumnBlockProps = {
    ...boxDefaults(SLIDE_LAYOUT),
    gap: 0,
    horizontalAlign: 'center',
    verticalAlign: 'center',
    backgroundColor: bgImage ? '' : '#0a0a0a',
    backgroundImage: bgImage,
    backgroundImageOpacity: bgImage ? 100 : 0,
    backgroundPosition: 'center',
    overlayColor: bgImage ? '#0a0a0a' : '',
    overlayOpacity: bgImage ? 75 : 0,
    items: [
      { type: 'Text', props: badgeProps(seed.badge) },
      { type: 'Text', props: titleProps(seed.title) },
      { type: 'Text', props: descriptionProps(seed.description) },
      { type: 'Button', props: ctaProps(seed.ctaLabel, seed.href) },
    ],
  };

  return { type: 'ColumnBlock', props };
}

/** Design-tab defaults, carried over from the previous monolithic HeroSlider. */
const SLIDE_SEEDS: HeroSlideSeed[] = [
  {
    badge: 'CORPORATE & LITIGATION',
    title: 'Defending Your Interests with Precision and Integrity',
    description:
      'Decades of proven courtroom and boardroom experience guiding Fortune 500 enterprises and emerging leaders.',
    ctaLabel: 'Request Case Evaluation',
    bgImage:
      'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1600&q=80',
  },
  {
    badge: 'GLOBAL REACH',
    title: 'Cross-Border Transactions & Regulatory Compliance',
    description:
      'Navigating international frameworks with dedicated multidisciplinary legal teams across major financial hubs.',
    ctaLabel: 'Explore Practice Areas',
    bgImage:
      'https://images.unsplash.com/photo-1450101499163-c8848c66ca85?auto=format&fit=crop&w=1600&q=80',
  },
  {
    badge: 'CLIENT FIRST',
    title: 'Modern Legal Solutions Tailored to Your Business',
    description:
      'Proactive risk management and strategic advisory designed to protect your organization at every stage.',
    ctaLabel: 'Speak With a Partner',
    bgImage: '',
  },
];

function createHeroCarouselProps(slides: HeroSlideSeed[]): CarouselBlockProps {
  return {
    items: slides.map(createHeroSlideNode),
    perView: 1,
    gap: 0,
    autoplayMs: 5000,
    showArrows: true,
    showDots: true,
    controlsColor: '#ffffff',
    layout: {
      padding: '0px',
      paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
      widthPercent: 100,
      align: 'center',
    },
  };
}

/**
 * Hero Slider as a Section preset: one full-bleed band wrapping a single-slide
 * Carousel of Boxes (background + Text + Button). Matches Team/CTA composition.
 */
export const HERO_SLIDER_PRESET: SectionBlockProps = {
  anchorId: '',
  background: 'ink',
  backgroundColor: '#0a0a0a',
  heightMode: 'auto',
  borderWidth: 1,
  borderStyle: 'solid',
  borderSides: 'bottom',
  borderColor: '#262626',
  borderRadius: 0,
  borderRadiusFull: false,
  boxShadow: 'none',
  widthMode: 'fill',
  position: 'static',
  insetTop: undefined,
  insetRight: undefined,
  insetBottom: undefined,
  insetLeft: undefined,
  zIndex: undefined,
  overflow: 'hidden',
  contentWidth: 'full',
  contentAlign: 'center',
  layout: {
    padding: '0px',
    paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [
    {
      type: 'CarouselBlock',
      props: createHeroCarouselProps(SLIDE_SEEDS),
    },
  ] as SectionBlockProps['items'],
};

/** Builds Section props for a migrated Design-path HeroSlider. */
export function createHeroSliderSectionProps(
  slides: HeroSlideSeed[],
  options?: { autoplayMs?: number; showArrows?: boolean; showDots?: boolean }
): SectionBlockProps {
  const carousel = createHeroCarouselProps(slides.length > 0 ? slides : SLIDE_SEEDS);
  if (typeof options?.autoplayMs === 'number') {
    carousel.autoplayMs = Math.max(0, options.autoplayMs);
  }
  if (typeof options?.showArrows === 'boolean') {
    carousel.showArrows = options.showArrows;
  }
  if (typeof options?.showDots === 'boolean') {
    carousel.showDots = options.showDots;
  }

  return {
    ...HERO_SLIDER_PRESET,
    items: [{ type: 'CarouselBlock', props: carousel }] as SectionBlockProps['items'],
  };
}
