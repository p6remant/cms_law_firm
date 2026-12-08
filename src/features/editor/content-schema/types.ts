import type {
  CmsEditorComponentProps,
  CmsEditorRootProps,
  PuckPageData,
} from '@/features/editor/types';

export const CONTENT_SCHEMA_VERSION = 1;

export const SUPPORTED_BLOCK_TYPES = [
  // Standard CMS blocks
  'Header',
  'Hero',
  'HeroSlider',
  'TeamSection',
  'ClientPartnerSection',
  'VideoUpload',
  'ImageUpload',
  'Logos',
  'Grid',
  'Flex',
  'Space',
  'Heading',
  'Text',
  'RichText',
  'Button',
  'Map',
  'FooterSimple',
  'Footer2',
  'CTA1',
  'CTA2',
  'FAQ1',
  'FAQ2',
  'Stats1',
  'Stats2',
  'Feature1',
  'Feature2',
  'Contact1',
  // Template blocks
  'NavHeader',
  'Container',
  'TextNode',
  'LinkNode',
  'ImageNode',
  'OrbitalShowcase',
  'AccordionList',
  'TabbedAccordion',
  'VideoFeatureCard',
  'ReviewVideoBanner',
  'ConsultationForm',
  'TeamGrid',
  'SkillBars',
  'CaseStudiesCarousel',
  'TestimonialCarousel',
  'MapEmbed',
  'NewsletterForm',
  'ArticleList',
] as const satisfies readonly (keyof CmsEditorComponentProps)[];

export type SupportedBlockType = (typeof SUPPORTED_BLOCK_TYPES)[number];

export interface PageValidationResult {
  valid: boolean;
  schemaVersion: number;
  data: PuckPageData;
  unknownBlockTypes: string[];
  warnings: string[];
}

export type { CmsEditorComponentProps, CmsEditorRootProps, PuckPageData };
