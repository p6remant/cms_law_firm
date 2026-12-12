import {
  createHeroSliderSectionProps,
  type HeroSlideSeed,
} from '@/editor-kit/blocks/hero/hero-slider-preset';
import { isTemplateHeroSliderProps } from '@/features/editor/utils/layout-utils';

type UnknownRecord = Record<string, unknown>;

function isRecord(value: unknown): value is UnknownRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function toTrimmedString(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function toFiniteNumber(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function toBoolean(value: unknown, fallback: boolean): boolean {
  return typeof value === 'boolean' ? value : fallback;
}

/**
 * True when a HeroSlider node still uses the flat Design-path `slides[]` shape
 * (not a Section preset and not a supplied-template slider).
 */
export function isLegacyDesignHeroSlider(node: unknown): boolean {
  if (!isRecord(node) || node.type !== 'HeroSlider' || !isRecord(node.props)) {
    return false;
  }
  const props = node.props;
  if (isTemplateHeroSliderProps(props)) {
    return false;
  }
  // Already converted: Section-shaped props with a slot of blocks.
  if (Array.isArray(props.items)) {
    return false;
  }
  return Array.isArray(props.slides);
}

function slideSeedFromLegacy(slide: unknown): HeroSlideSeed | null {
  if (!isRecord(slide)) return null;
  const title = toTrimmedString(slide.title);
  const badge = toTrimmedString(slide.badge);
  const description = toTrimmedString(slide.description) || toTrimmedString(slide.subtitle);
  const ctaLabel = toTrimmedString(slide.ctaLabel) || toTrimmedString(slide.buttonText);
  const bgImage = toTrimmedString(slide.bgImage) || toTrimmedString(slide.image);
  const href = toTrimmedString(slide.buttonHref) || '#contact';

  if (!title && !badge && !description && !ctaLabel && !bgImage) {
    return null;
  }

  return {
    badge: badge || 'CMS LAW PLATFORM',
    title: title || 'Add a slide title',
    description: description || 'Update this slide copy in the editor.',
    ctaLabel: ctaLabel || 'Get started',
    bgImage,
    href,
  };
}

function migrateLegacyDesignHeroSlider(node: UnknownRecord): UnknownRecord {
  const props = isRecord(node.props) ? node.props : {};
  const rawSlides = Array.isArray(props.slides) ? props.slides : [];
  const slides = rawSlides
    .map(slideSeedFromLegacy)
    .filter((seed): seed is HeroSlideSeed => seed !== null);

  const autoScroll = toBoolean(props.autoScroll, true);
  const autoScrollInterval = toFiniteNumber(props.autoScrollInterval, 5000);

  const sectionProps = createHeroSliderSectionProps(slides, {
    autoplayMs: autoScroll ? autoScrollInterval : 0,
    showArrows: toBoolean(props.showArrows, true),
    showDots: toBoolean(props.showDots, true),
  });

  if (typeof props.anchorId === 'string' && props.anchorId.trim()) {
    sectionProps.anchorId = props.anchorId.trim();
  }

  return { type: 'HeroSlider', props: sectionProps };
}

function containsLegacyDesignHeroSlider(value: unknown): boolean {
  if (Array.isArray(value)) {
    return value.some(containsLegacyDesignHeroSlider);
  }
  if (!isRecord(value)) {
    return false;
  }
  if (isLegacyDesignHeroSlider(value)) {
    return true;
  }
  return Object.values(value).some(containsLegacyDesignHeroSlider);
}

/**
 * Converts saved Design-tab HeroSlider nodes (flat `slides[]`) into the Section
 * + Carousel + Box preset tree. Template-shaped HeroSliders are left alone.
 */
export function migrateLegacyHeroSliderData<T>(data: T): T {
  if (!containsLegacyDesignHeroSlider(data)) {
    return data;
  }

  const visit = (value: unknown): unknown => {
    if (Array.isArray(value)) {
      return value.map(visit);
    }
    if (!isRecord(value)) {
      return value;
    }
    if (isLegacyDesignHeroSlider(value)) {
      return migrateLegacyDesignHeroSlider(value);
    }
    return Object.fromEntries(Object.entries(value).map(([key, entry]) => [key, visit(entry)]));
  };

  return visit(data) as T;
}
