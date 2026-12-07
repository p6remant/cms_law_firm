import { type ComponentType, type CSSProperties } from 'react';
import type { CustomField } from '@puckeditor/core';
import { type ArrayField, type ObjectField, type PuckContext } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { BlockWidthWrapper } from '@/features/editor/components/BlockWidthWrapper';
import { blockComponents } from '@/features/editor/config/block-components';
import { Contact1 } from '@/features/editor/components/contact';
import { CTA1, CTA2 } from '@/features/editor/components/cta';
import { FAQ1, FAQ2 } from '@/features/editor/components/faq';
import { Feature1, Feature2 } from '@/features/editor/components/feature';
import {
  ClientPartnerBlock,
  HeaderBlock,
  HeroSliderBlock,
  ImageBlock,
  // PdfBlock,
  TeamSliderBlock,
  VideoBlock,
} from '@/features/editor/components/blocks';
import { FieldTabs } from '@/features/editor/components/FieldTabs';
import { InlineTextBlock } from '@/features/editor/components/InlineTextBlock';
import { MediaUploadInput } from '@/features/editor/components/MediaUploadField';
import { TemplateNodeView } from '@/features/editor/components/TemplateNodeRenderer';
import { Footer2, FooterSimple } from '@/features/editor/components/footer';
import { MapBlock } from '@/features/editor/components/MapBlock';
import { Stats1, Stats2 } from '@/features/editor/components/stats';
import {
  ALIGN_OPTIONS,
  AUTO_SCROLL_INTERVAL_OPTIONS,
  BOOLEAN_RADIO_OPTIONS,
  CLIENT_COLUMNS_OPTIONS,
  DEFAULT_LAYOUT,
  FONT_FAMILY_OPTIONS,
  FORM_ACTION_TYPE_OPTIONS,
  FORM_SUBMIT_MODE_OPTIONS,
  MAP_THEME_OPTIONS,
  getGridColumnsClass,
  getTextAlignClass,
  IMAGE_ASPECT_RATIO_OPTIONS,
  IMAGE_COLUMNS_OPTIONS,
  IMAGE_OBJECT_FIT_OPTIONS,
  layoutField,
  MAP_ASPECT_RATIO_OPTIONS,
  MAP_HEIGHT_OPTIONS,
  MAP_LOCATION_MODE_OPTIONS,
  // PDF_DISPLAY_MODE_OPTIONS,
  // PDF_PREVIEW_HEIGHT_OPTIONS,
  SCROLL_DIRECTION_OPTIONS,
  SOCIAL_PLATFORM_OPTIONS,
  SPACING_OPTIONS,
  TEAM_CARDS_PER_VIEW_OPTIONS,
  TEAM_IMAGE_SHAPE_OPTIONS,
  VIDEO_ASPECT_RATIO_OPTIONS,
} from '@/features/editor/config/field-options';
import {
  type CmsEditorComponentProps,
  type CTAActionType,
  type CTAButtonProps,
  type CTAButtonVariant,
  type CTAFeatureItem,
  type FAQContactCTAProps,
  type FAQItem,
  type FeatureIconName,
  type FeatureItem,
  type FooterColumn,
  type FooterLinkItem,
  type HeroSlideItem,
  type LayoutFieldProps,
  type MediaType,
  type PuckConfig,
  type PuckPageData,
  type SocialLinkItem,
  type StatItem,
  type TemplateArticleItem,
  type TemplateCaseStudyItem,
  type TemplateFAQCategory,
  type TemplateFAQItem,
  type TemplateNavigationLink,
  type TemplatePracticeArea,
  type TemplatePracticeDetail,
  type TemplateSkillItem,
  type TemplateTeamMember,
  type TemplateTestimonialItem,
} from '@/features/editor/types';
import { DEFAULT_PAGE_DATA } from '../utils/editor-storage';
import { DEFAULT_FOOTER_2_DATA, DEFAULT_FOOTER_SIMPLE_DATA } from '../utils/footer-utils';
import { DEFAULT_CTA1_DATA, DEFAULT_CTA2_DATA } from '../utils/cta-utils';
import { DEFAULT_FAQ1_DATA, DEFAULT_FAQ2_DATA } from '../utils/faq-utils';
import { DEFAULT_STATS1_DATA, DEFAULT_STATS2_DATA } from '../utils/stats-utils';
import {
  DEFAULT_FEATURE1_DATA,
  DEFAULT_FEATURE2_DATA,
  FEATURE_ICON_NAMES,
} from '../utils/feature-utils';
import { DEFAULT_CONTACT1_DATA } from '../utils/contact-utils';
import { resolveFormSubmitMode } from '../utils/form-utils';
import { isTemplateHeroSliderProps } from '../utils/layout-utils';

function createMediaUploadField<T extends string | undefined = string>(options: {
  label: string;
  mediaType: MediaType;
  placeholder?: string;
}): CustomField<T> {
  return {
    type: 'custom',
    label: options.label,
    render: ({ value, onChange, readOnly }) => (
      <MediaUploadInput
        label={options.label}
        mediaType={options.mediaType}
        value={typeof value === 'string' ? value : ''}
        onChange={(nextValue) => {
          onChange(nextValue as T);
        }}
        placeholder={options.placeholder}
        readOnly={readOnly}
      />
    ),
  };
}

const footerSocialLinksField: ArrayField<SocialLinkItem[]> = {
  type: 'array',
  label: 'Social Icons',
  getItemSummary: (item) => item.label || item.platform,
  defaultItemProps: {
    platform: 'facebook',
    href: 'https://facebook.com',
    label: 'Facebook',
  },
  arrayFields: {
    platform: {
      type: 'select',
      label: 'Platform',
      options: SOCIAL_PLATFORM_OPTIONS,
    },
    href: { type: 'text', label: 'Profile URL' },
    label: { type: 'text', label: 'Accessible Label (Optional)' },
  },
};

const footerLinkColumnsField: ArrayField<FooterColumn[]> = {
  type: 'array',
  label: 'Link Columns',
  getItemSummary: (item) => item.title || 'Link Column',
  defaultItemProps: {
    title: 'Links',
    links: [{ label: 'New Link', href: '#', isExternal: false }],
  },
  arrayFields: {
    title: { type: 'text', label: 'Column Title (Optional)' },
    links: {
      type: 'array',
      label: 'Links',
      getItemSummary: (item) => item.label || 'Link',
      defaultItemProps: {
        label: 'New Link',
        href: '#',
        isExternal: false,
      },
      arrayFields: {
        label: { type: 'text', label: 'Link Label' },
        href: { type: 'text', label: 'URL / Path' },
        isExternal: {
          type: 'radio',
          label: 'Open in New Tab',
          options: [
            { label: 'Auto', value: false },
            { label: 'External', value: true },
          ],
        },
      },
    },
  },
};

const footerBottomLinksField: ArrayField<FooterLinkItem[]> = {
  type: 'array',
  label: 'Bottom Bar Links',
  getItemSummary: (item) => item.label || 'Link',
  defaultItemProps: {
    label: 'Link',
    href: '#',
    isExternal: false,
  },
  arrayFields: {
    label: { type: 'text', label: 'Link Label' },
    href: { type: 'text', label: 'URL / Path' },
    isExternal: {
      type: 'radio',
      label: 'Open in New Tab',
      options: [
        { label: 'Auto', value: false },
        { label: 'External', value: true },
      ],
    },
  },
};

const CTA_ACTION_TYPE_OPTIONS: { label: string; value: CTAActionType }[] = [
  { label: 'Newsletter', value: 'newsletter' },
  { label: 'Buttons', value: 'button' },
];

const CTA_BUTTON_VARIANT_OPTIONS: { label: string; value: CTAButtonVariant }[] = [
  { label: 'Primary', value: 'primary' },
  { label: 'Secondary', value: 'secondary' },
  { label: 'Outline', value: 'outline' },
  { label: 'Ghost', value: 'ghost' },
];

const CTA_TARGET_OPTIONS: { label: string; value: '_self' | '_blank' }[] = [
  { label: 'Same Tab (_self)', value: '_self' },
  { label: 'New Tab (_blank)', value: '_blank' },
];

function createCTAButtonField(label: string): ObjectField<CTAButtonProps> {
  return {
    type: 'object',
    label,
    collapsible: true,
    defaultExpanded: true,
    objectFields: {
      text: { type: 'text', label: 'Button Text' },
      href: { type: 'text', label: 'Link URL / Path' },
      target: { type: 'radio', label: 'Open Target', options: CTA_TARGET_OPTIONS },
      variant: { type: 'select', label: 'Button Variant', options: CTA_BUTTON_VARIANT_OPTIONS },
    },
  };
}

const ctaFeaturesField: ArrayField<CTAFeatureItem[]> = {
  type: 'array',
  label: 'Feature Highlights',
  getItemSummary: (item) => item.text || 'Feature',
  defaultItemProps: {
    text: 'Dedicated support from start to finish',
  },
  arrayFields: {
    text: { type: 'text', label: 'Feature Text' },
  },
};

const FAQ_ALLOW_MULTIPLE_OPTIONS: { label: string; value: boolean }[] = [
  { label: 'Single', value: false },
  { label: 'Multiple', value: true },
];

const faqItemsField: ArrayField<FAQItem[]> = {
  type: 'array',
  label: 'FAQ Items',
  getItemSummary: (item) => item.question || 'FAQ Item',
  defaultItemProps: {
    question: 'New question?',
    answer: 'Provide a clear, concise answer here.',
  },
  arrayFields: {
    question: { type: 'text', label: 'Question' },
    answer: { type: 'textarea', label: 'Answer' },
  },
};

const faqContactCtaField: ObjectField<FAQContactCTAProps> = {
  type: 'object',
  label: 'Contact Card CTA',
  collapsible: true,
  defaultExpanded: true,
  objectFields: {
    title: { type: 'text', label: 'Card Title' },
    description: { type: 'textarea', label: 'Card Description' },
    buttonText: { type: 'text', label: 'Button Text' },
    buttonHref: { type: 'text', label: 'Button URL / Path' },
    buttonTarget: { type: 'radio', label: 'Open Target', options: CTA_TARGET_OPTIONS },
    buttonVariant: {
      type: 'select',
      label: 'Button Variant',
      options: CTA_BUTTON_VARIANT_OPTIONS,
    },
  },
};

const statItemsField: ArrayField<StatItem[]> = {
  type: 'array',
  label: 'Metrics',
  getItemSummary: (item) =>
    item.value && item.label
      ? `${item.value} — ${item.label}`
      : item.label || item.value || 'Metric',
  defaultItemProps: {
    value: '95%',
    label: 'New Metric',
    description: 'Brief supporting context for this figure.',
  },
  arrayFields: {
    value: { type: 'text', label: 'Metric Value' },
    label: { type: 'text', label: 'Metric Label' },
    description: { type: 'textarea', label: 'Supporting Note (Optional)' },
  },
};

const FEATURE_COLUMNS_OPTIONS: { label: string; value: 2 | 3 | 4 }[] = [
  { label: '2 Columns', value: 2 },
  { label: '3 Columns', value: 3 },
  { label: '4 Columns', value: 4 },
];

const FEATURE_CARD_MODE_OPTIONS: { label: string; value: 'card' | 'flat' }[] = [
  { label: 'Card (Bordered)', value: 'card' },
  { label: 'Flat (Hairline)', value: 'flat' },
];

const FEATURE_MEDIA_POSITION_OPTIONS: { label: string; value: 'left' | 'right' }[] = [
  { label: 'Left', value: 'left' },
  { label: 'Right', value: 'right' },
];

const FEATURE_ICON_LABELS: Record<FeatureIconName, string> = {
  sparkles: 'Sparkles',
  shield: 'Shield',
  zap: 'Zap',
  layers: 'Layers',
  globe: 'Globe',
  lock: 'Lock',
  users: 'Users',
  'bar-chart': 'Bar Chart',
  'check-circle': 'Check Circle',
};

const FEATURE_ICON_OPTIONS: { label: string; value: FeatureIconName }[] = FEATURE_ICON_NAMES.map(
  (icon) => ({
    label: FEATURE_ICON_LABELS[icon],
    value: icon,
  })
);

const featureItemsField: ArrayField<FeatureItem[]> = {
  type: 'array',
  label: 'Feature Items',
  getItemSummary: (item) => item.title || 'Feature Item',
  defaultItemProps: {
    icon: 'check-circle',
    title: 'New Feature',
    description: 'Describe how this capability supports clear execution.',
  },
  arrayFields: {
    icon: {
      type: 'select',
      label: 'Icon',
      options: FEATURE_ICON_OPTIONS,
    },
    title: { type: 'text', label: 'Title' },
    description: { type: 'textarea', label: 'Description' },
  },
};

const FORM_BUTTON_ACTION_FIELD_KEYS = new Set(['submitMode', 'actionType', 'redirectUrl']);

/**
 * Creates shared Puck inspector field definitions for form submit mode, action type, and redirect link.
 */
function createFormButtonActionFields() {
  return {
    submitMode: {
      type: 'radio' as const,
      label: 'Submit Mode',
      options: FORM_SUBMIT_MODE_OPTIONS,
    },
    actionType: {
      type: 'select' as const,
      label: 'Action Type',
      options: FORM_ACTION_TYPE_OPTIONS,
    },
    redirectUrl: {
      type: 'text' as const,
      label: 'Custom Redirect Link',
      placeholder: 'https://example.com/thank-you or /thank-you',
    },
  };
}

/**
 * Filters form button action fields in Puck resolveFields based on visibility and active submit mode.
 */
function resolveFormButtonActionFields<TFields extends Record<string, unknown>>(
  fields: TFields,
  submitMode: unknown,
  showControls = true
): TFields {
  if (!showControls) {
    return Object.fromEntries(
      Object.entries(fields).filter(([key]) => !FORM_BUTTON_ACTION_FIELD_KEYS.has(key))
    ) as TFields;
  }

  const mode = resolveFormSubmitMode(submitMode);
  const hiddenFieldKey = mode === 'redirect' ? 'actionType' : 'redirectUrl';

  return Object.fromEntries(
    Object.entries(fields).filter(([key]) => key !== hiddenFieldKey)
  ) as TFields;
}

type ResizableRenderProps = {
  id: string;
  layout?: Partial<LayoutFieldProps>;
  puck?: Partial<PuckContext>;
};

function isLayoutFieldValue(value: unknown): value is Partial<LayoutFieldProps> {
  return typeof value === 'object' && value !== null;
}

/**
 * Returns true when a component's layout field exposes the percentage width control.
 * Layouts without it are fit-to-content and are never width-resizable.
 */
function layoutSupportsWidthPercent(fields?: Record<string, unknown> | null): boolean {
  const layoutField = fields?.layout;
  if (!layoutField || typeof layoutField !== 'object') {
    return false;
  }

  const objectFields = (layoutField as { objectFields?: Record<string, unknown> }).objectFields;
  return Boolean(objectFields && 'widthPercent' in objectFields);
}

function wrapPuckComponents(components: PuckConfig['components']): PuckConfig['components'] {
  const entries = (Object.keys(components) as (keyof CmsEditorComponentProps)[]).map((key) => {
    const config = components[key];
    if (!config || !config.fields || !('layout' in config.fields)) {
      return [key, config] as const;
    }

    const fitContent = !layoutSupportsWidthPercent(config.fields);
    const OriginalRender = config.render as unknown as ComponentType<ResizableRenderProps>;
    return [
      key,
      {
        ...config,
        inline: true,
        render: (props: ResizableRenderProps) => {
          if (key === 'HeroSlider' && isTemplateHeroSliderProps(props)) {
            return <OriginalRender {...props} />;
          }
          return (
            <BlockWidthWrapper
              layout={isLayoutFieldValue(props.layout) ? props.layout : undefined}
              fitContent={fitContent}
              dragRef={props.puck?.dragRef}
            >
              <OriginalRender {...props} />
            </BlockWidthWrapper>
          );
        },
      },
    ] as const;
  });

  return Object.fromEntries(entries) as PuckConfig['components'];
}

const puckCategories: PuckConfig['categories'] = {
  header: {
    title: 'Header',
    components: ['Header'],
  },
  hero: {
    title: 'Hero',
    components: ['HeroSlider', 'Hero'],
  },
  sections: {
    title: 'Sections',
    components: ['Feature1', 'Feature2', 'TeamSection', 'CTA1', 'CTA2', 'FAQ1', 'FAQ2'],
  },
  socialProof: {
    title: 'Social Proof',
    components: ['ClientPartnerSection', 'Logos', 'Stats1', 'Stats2'],
  },
  mediaContact: {
    title: 'Contact',
    components: ['Contact1'],
  },
  primitiveBlocks: {
    visible: false,
    components: [
      'ImageUpload',
      'VideoUpload',
      'Map',
      'Grid',
      'Flex',
      'Space',
      'Heading',
      'Text',
      'RichText',
      'Button',
    ],
  },
  footer: {
    title: 'Footer',
    components: ['FooterSimple', 'Footer2'],
  },
  other: {
    visible: false,
  },
};

const puckComponents: PuckConfig['components'] = {
  Header: {
    label: 'Header',
    fields: {
      brandName: { type: 'text', label: 'Brand Name', contentEditable: true },
      logoUrl: { type: 'text', label: 'Logo URL' },
      navItems: {
        type: 'array',
        label: 'Navigation Links',
        getItemSummary: (item) => item.label || 'Nav Item',
        defaultItemProps: {
          label: 'Practice Areas',
        },
        arrayFields: {
          label: { type: 'text', label: 'Label', contentEditable: true },
        },
      },
      ctaLabel: { type: 'text', label: 'CTA Label', contentEditable: true },
      showCta: {
        type: 'radio',
        label: 'Show CTA',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      sticky: {
        type: 'radio',
        label: 'Sticky Header',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      theme: {
        type: 'radio',
        label: 'Theme',
        options: MAP_THEME_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.brandName}
            {fields.logoUrl}
            {fields.navItems}
            {fields.ctaLabel}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.sticky}
            {fields.showCta}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      brandName: 'Vanguard Legal LLP',
      logoUrl: '',
      navItems: [
        { label: 'Practice Areas' },
        { label: 'Our Attorneys' },
        { label: 'Case Results' },
        { label: 'Insights' },
        { label: 'Contact' },
      ],
      ctaLabel: 'Book Consultation',
      showCta: true,
      sticky: false,
      theme: 'light',
      layout: { padding: '24px' },
    },
    render: (props) => <HeaderBlock {...props} />,
  },

  HeroSlider: {
    label: 'Hero Slider',
    fields: {
      slides: {
        type: 'array',
        label: 'Slides',
        getItemSummary: (item) => item.title || 'Slide',
        defaultItemProps: {
          badge: 'LEGAL EXCELLENCE',
          title: 'Strategic Legal Counsel for Complex Challenges',
          description:
            'Trusted representation in corporate law, commercial litigation, and international arbitration.',
          ctaLabel: 'Schedule a Consultation',
          bgImage: '',
        },
        arrayFields: {
          badge: { type: 'text', label: 'Badge', contentEditable: true },
          title: { type: 'text', label: 'Title', contentEditable: true },
          description: { type: 'textarea', label: 'Description', contentEditable: true },
          ctaLabel: { type: 'text', label: 'Button Label', contentEditable: true },
          bgImage: { type: 'text', label: 'Background Image URL' },
        },
      },
      showArrows: {
        type: 'radio',
        label: 'Show Arrows',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      showDots: {
        type: 'radio',
        label: 'Show Dots',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      autoScroll: {
        type: 'radio',
        label: 'Auto Scroll',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      autoScrollInterval: {
        type: 'select',
        label: 'Scroll Speed',
        options: AUTO_SCROLL_INTERVAL_OPTIONS,
      },
      scrollDirection: {
        type: 'radio',
        label: 'Scroll Direction',
        options: SCROLL_DIRECTION_OPTIONS,
      },
      align: {
        type: 'radio',
        label: 'Alignment',
        options: ALIGN_OPTIONS,
      },
      theme: {
        type: 'radio',
        label: 'Theme',
        options: [
          { label: 'Dark', value: 'dark' },
          { label: 'Light', value: 'light' },
        ],
      },
      layout: layoutField,
    },
    resolveFields: (data, { fields }) => {
      if (isTemplateHeroSliderProps(data.props)) {
        const templateSlidesField: ArrayField<HeroSlideItem[]> = {
          type: 'array',
          label: 'Slides',
          getItemSummary: (item) => item.title || 'Slide',
          defaultItemProps: {
            id: 'new-slide',
            title: 'Strategic Legal Advisory',
            subtitle:
              'Premier corporate, commercial, and litigation counsel with proven courtroom excellence.',
            buttonText: 'CONTACT NOW',
            buttonHref: '#contact',
            image: '',
          },
          arrayFields: {
            title: { type: 'text', label: 'Title', contentEditable: true },
            subtitle: { type: 'textarea', label: 'Subtitle', contentEditable: true },
            buttonText: { type: 'text', label: 'Button Label', contentEditable: true },
            buttonHref: { type: 'text', label: 'Button Link' },
            image: createMediaUploadField({
              label: 'Background Image',
              mediaType: 'image',
              placeholder: 'https://...',
            }),
          },
        };
        return {
          slides: templateSlidesField,
          autoplayDurationMs: {
            type: 'number',
            label: 'Autoplay Duration (ms)',
            min: 0,
            max: 30000,
          },
          anchorId: { type: 'text', label: 'Anchor ID' },
        } as typeof fields;
      }
      return fields;
    },
    renderFields: ({ fields }) => {
      const dynamicFields = fields as Record<string, React.ReactNode>;
      if ('autoplayDurationMs' in dynamicFields) {
        return (
          <>
            {dynamicFields.slides}
            {dynamicFields.autoplayDurationMs}
            {dynamicFields.anchorId}
          </>
        );
      }
      return (
        <FieldTabs
          content={<>{fields.slides}</>}
          appearance={
            <>
              {fields.theme}
              {fields.align}
              {fields.showArrows}
              {fields.showDots}
              {fields.autoScroll}
              {fields.layout}
            </>
          }
        />
      );
    },
    defaultProps: {
      slides: [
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
      ],
      showArrows: true,
      showDots: true,
      autoScroll: true,
      autoScrollInterval: 5000,
      scrollDirection: 'right',
      align: 'center',
      theme: 'dark',
      layout: { padding: '0px' },
    },
    render: (props) =>
      isTemplateHeroSliderProps(props) ? (
        <TemplateNodeView node={{ type: 'HeroSlider', props }} />
      ) : (
        <HeroSliderBlock {...props} />
      ),
  },

  TeamSection: {
    label: 'Team',
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow', contentEditable: true },
      title: { type: 'text', label: 'Title', contentEditable: true },
      description: { type: 'textarea', label: 'Description', contentEditable: true },
      members: {
        type: 'array',
        label: 'Team Members',
        getItemSummary: (item) => item.name || 'Team Member',
        defaultItemProps: {
          name: 'Alex Morgan',
          role: 'Senior Partner',
          bio: 'Specializes in corporate mergers, acquisitions, and securities law.',
          imageUrl: '',
        },
        arrayFields: {
          name: { type: 'text', label: 'Name', contentEditable: true },
          role: { type: 'text', label: 'Role', contentEditable: true },
          bio: { type: 'textarea', label: 'Bio', contentEditable: true },
          imageUrl: { type: 'text', label: 'Image URL' },
        },
      },
      imageShape: {
        type: 'radio',
        label: 'Image Shape',
        options: TEAM_IMAGE_SHAPE_OPTIONS,
      },
      cardsPerView: {
        type: 'select',
        label: 'Cards Per Row',
        options: TEAM_CARDS_PER_VIEW_OPTIONS,
      },
      showArrows: {
        type: 'radio',
        label: 'Show Arrows',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      showDots: {
        type: 'radio',
        label: 'Show Dots',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      autoScroll: {
        type: 'radio',
        label: 'Auto Scroll',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      autoScrollInterval: {
        type: 'select',
        label: 'Scroll Speed',
        options: AUTO_SCROLL_INTERVAL_OPTIONS,
      },
      scrollDirection: {
        type: 'radio',
        label: 'Scroll Direction',
        options: SCROLL_DIRECTION_OPTIONS,
      },
      theme: {
        type: 'radio',
        label: 'Theme',
        options: MAP_THEME_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.title}
            {fields.description}
            {fields.members}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.cardsPerView}
            {fields.imageShape}
            {fields.showArrows}
            {fields.showDots}
            {fields.autoScroll}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      eyebrow: 'OUR ATTORNEYS',
      title: 'Experienced Legal Leadership',
      description:
        'Meet the dedicated partners and attorneys committed to delivering exceptional outcomes for our clients.',
      imageShape: 'square',
      cardsPerView: 3,
      members: [
        {
          name: 'Eleanor Vance, Esq.',
          role: 'Managing Partner — Corporate Law',
          bio: 'Over 20 years advising global enterprises on cross-border M&A and corporate governance.',
          imageUrl:
            'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
        },
        {
          name: 'Marcus Sterling, Esq.',
          role: 'Head of Commercial Litigation',
          bio: 'Trial lawyer with an extensive track record in high-stakes commercial disputes and arbitration.',
          imageUrl:
            'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80',
        },
        {
          name: 'Sophia Chen, Esq.',
          role: 'Partner — Intellectual Property',
          bio: 'Protects technology portfolios, patents, and brand assets for leading innovators.',
          imageUrl:
            'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80',
        },
        {
          name: 'David Thorne, Esq.',
          role: 'Partner — Real Estate & Finance',
          bio: 'Represents institutional investors and developers in complex commercial real estate transactions.',
          imageUrl:
            'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80',
        },
      ],
      showArrows: true,
      showDots: true,
      autoScroll: false,
      autoScrollInterval: 5000,
      scrollDirection: 'right',
      theme: 'light',
      layout: { padding: '48px' },
    },
    render: (props) => <TeamSliderBlock {...props} />,
  },

  ClientPartnerSection: {
    label: 'Clients & Partners',
    fields: {
      title: { type: 'text', label: 'Heading', contentEditable: true },
      items: {
        type: 'array',
        label: 'Partners',
        getItemSummary: (item) => item.name || 'Partner',
        defaultItemProps: {
          name: 'New Partner',
          imageUrl: '',
        },
        arrayFields: {
          name: { type: 'text', label: 'Name', contentEditable: true },
          imageUrl: { type: 'text', label: 'Logo URL' },
        },
      },
      columns: {
        type: 'radio',
        label: 'Columns',
        options: CLIENT_COLUMNS_OPTIONS,
      },
      theme: {
        type: 'radio',
        label: 'Theme',
        options: MAP_THEME_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.title}
            {fields.items}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.columns}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      title: 'Trusted by our customers & partners',
      columns: 4,
      items: [
        { name: 'Google', imageUrl: '' },
        { name: 'prismic', imageUrl: '' },
        { name: 'netlify', imageUrl: '' },
        { name: 'Lattice', imageUrl: '' },
        { name: 'attio', imageUrl: '' },
        { name: 'Clearbit', imageUrl: '' },
        { name: 'hotjar', imageUrl: '' },
        { name: 'draftbit', imageUrl: '' },
        { name: 'Gem', imageUrl: '' },
        { name: 'hopin', imageUrl: '' },
        { name: 'outline', imageUrl: '' },
        { name: 'Help Scout', imageUrl: '' },
      ],
      theme: 'light',
      layout: { padding: '48px' },
    },
    render: (props) => <ClientPartnerBlock {...props} />,
  },

  VideoUpload: {
    label: 'Video',
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow', contentEditable: true },
      title: { type: 'text', label: 'Title', contentEditable: true },
      description: { type: 'textarea', label: 'Description', contentEditable: true },
      videoUrl: createMediaUploadField({
        label: 'Video File / URL',
        mediaType: 'video',
        placeholder: 'Paste MP4, WebM, YouTube, or Vimeo URL...',
      }),
      posterUrl: createMediaUploadField({
        label: 'Poster Image',
        mediaType: 'image',
        placeholder: 'Paste poster thumbnail image URL...',
      }),
      caption: { type: 'text', label: 'Caption', contentEditable: true },
      autoPlayOnScroll: {
        type: 'radio',
        label: 'Autoplay on Scroll',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      loop: {
        type: 'radio',
        label: 'Loop',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      muted: {
        type: 'radio',
        label: 'Muted',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      showControls: {
        type: 'radio',
        label: 'Show Controls',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      aspectRatio: {
        type: 'select',
        label: 'Aspect Ratio',
        options: VIDEO_ASPECT_RATIO_OPTIONS,
      },
      theme: {
        type: 'radio',
        label: 'Theme',
        options: MAP_THEME_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.title}
            {fields.description}
            {fields.videoUrl}
            {fields.posterUrl}
            {fields.caption}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.aspectRatio}
            {fields.autoPlayOnScroll}
            {fields.loop}
            {fields.muted}
            {fields.showControls}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      eyebrow: 'FIRM OVERVIEW',
      title: 'Inside Our Global Litigation & Advisory Practice',
      description:
        'Watch how our multidisciplinary legal teams navigate high-stakes corporate transactions and courtroom advocacy. Video automatically plays as visitors scroll to this section.',
      videoUrl:
        'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4',
      posterUrl:
        'https://images.unsplash.com/photo-1589829545856-d10d557cf95f?auto=format&fit=crop&w=1400&q=80',
      caption: 'Vanguard Legal LLP — Annual Practice Overview & Client Impact Briefing',
      autoPlayOnScroll: true,
      loop: true,
      muted: true,
      showControls: true,
      aspectRatio: '16/9',
      theme: 'light',
      layout: { padding: '48px' },
    },
    render: (props) => <VideoBlock {...props} />,
  },
  ImageUpload: {
    label: 'Image Gallery',
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow', contentEditable: true },
      title: { type: 'text', label: 'Title', contentEditable: true },
      description: { type: 'textarea', label: 'Description', contentEditable: true },
      items: {
        type: 'array',
        label: 'Images',
        getItemSummary: (item) => item.alt || 'Image Item',
        defaultItemProps: {
          imageUrl: '',
          alt: 'Law Firm Office',
          caption: 'Executive conference suite and legal research library.',
          category: 'Office',
        },
        arrayFields: {
          imageUrl: createMediaUploadField({
            label: 'Image File / URL',
            mediaType: 'image',
            placeholder: 'Paste image URL or upload file...',
          }),
          alt: { type: 'text', label: 'Title / Alt Text', contentEditable: true },
          caption: { type: 'textarea', label: 'Caption', contentEditable: true },
          category: { type: 'text', label: 'Category' },
        },
      },
      columns: {
        type: 'select',
        label: 'Columns',
        options: IMAGE_COLUMNS_OPTIONS,
      },
      aspectRatio: {
        type: 'select',
        label: 'Aspect Ratio',
        options: IMAGE_ASPECT_RATIO_OPTIONS,
      },
      objectFit: {
        type: 'radio',
        label: 'Image Fit',
        options: IMAGE_OBJECT_FIT_OPTIONS,
      },
      showCaptions: {
        type: 'radio',
        label: 'Show Captions',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      enableLightbox: {
        type: 'radio',
        label: 'Lightbox on Click',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      theme: {
        type: 'radio',
        label: 'Theme',
        options: MAP_THEME_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.title}
            {fields.description}
            {fields.items}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.columns}
            {fields.aspectRatio}
            {fields.objectFit}
            {fields.showCaptions}
            {fields.enableLightbox}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      eyebrow: 'VISUAL GALLERY',
      title: 'Our Offices & Legal Chambers',
      description:
        'Explore our global headquarters, arbitration chambers, and client briefing centers.',
      columns: 3,
      aspectRatio: '4/3',
      objectFit: 'cover',
      rounded: false,
      showCaptions: true,
      enableLightbox: true,
      items: [
        {
          imageUrl:
            'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
          alt: 'Manhattan Executive Boardroom',
          caption: 'Primary arbitration and cross-border M&A briefing suite in New York.',
          category: 'Headquarters',
        },
        {
          imageUrl:
            'https://images.unsplash.com/photo-1507679799987-c73779587ccf?auto=format&fit=crop&w=1000&q=80',
          alt: 'Appellate Litigation Practice',
          caption: 'Dedicated trial preparation and appellate strategy team.',
          category: 'Litigation',
        },
        {
          imageUrl:
            'https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?auto=format&fit=crop&w=1000&q=80',
          alt: 'Financial District Tower',
          caption: 'Serving institutional clients across North America, Europe, and Asia.',
          category: 'Global Presence',
        },
      ],
      theme: 'light',
      layout: { padding: '48px' },
    },
    render: (props) => <ImageBlock {...props} />,
  },

  /*
    PdfUpload: {
      label: 'PDF Document',
      fields: {
        eyebrow: { type: 'text', label: 'Eyebrow', contentEditable: true },
        title: { type: 'text', label: 'Section Title', contentEditable: true },
        description: { type: 'textarea', label: 'Description', contentEditable: true },
        pdfUrl: createMediaUploadField({
          label: 'PDF File / URL',
          mediaType: 'pdf',
          placeholder: 'Upload a .pdf file or paste document URL...',
        }),
        fileName: { type: 'text', label: 'Document File Name', contentEditable: true },
        fileSize: { type: 'text', label: 'File Size Label (e.g. 2.4 MB)' },
        pageCount: { type: 'text', label: 'Page Count Label (e.g. 18 Pages)' },
        showDownloadButton: {
          type: 'radio',
          label: 'Show Download Button',
          options: BOOLEAN_RADIO_OPTIONS,
        },
        downloadButtonLabel: { type: 'text', label: 'Download Button Label' },
        displayMode: {
          type: 'radio',
          label: 'Display Mode',
          options: PDF_DISPLAY_MODE_OPTIONS,
        },
        previewHeight: {
          type: 'select',
          label: 'Embedded Viewer Height',
          options: PDF_PREVIEW_HEIGHT_OPTIONS,
        },
        theme: {
          type: 'radio',
          label: 'Theme',
          options: MAP_THEME_OPTIONS,
        },
        layout: layoutField,
      },
      renderFields: ({ fields }) => (
        <FieldTabs
          content={
            <>
              {fields.eyebrow}
              {fields.title}
              {fields.description}
              {fields.pdfUrl}
              {fields.fileName}
              {fields.fileSize}
              {fields.pageCount}
              {fields.downloadButtonLabel}
            </>
          }
          appearance={
            <>
              {fields.displayMode}
              {fields.previewHeight}
              {fields.showDownloadButton}
              {fields.theme}
              {fields.layout}
            </>
          }
        />
      ),
      defaultProps: {
        eyebrow: 'LEGAL PUBLICATIONS & FILINGS',
        title: '2026 Corporate Governance & Regulatory Compliance Guide',
        description:
          'Review or download our comprehensive legal briefing covering SEC disclosure standards, fiduciary duties, and cross-border compliance frameworks.',
        pdfUrl: 'https://www.w3.org/WAI/ER/tests/xhtml/testfiles/resources/pdf/dummy.pdf',
        fileName: 'Corporate-Governance-Compliance-Guide-2026.pdf',
        fileSize: '1.8 MB',
        pageCount: '12 Pages',
        displayMode: 'viewer',
        previewHeight: 'md',
        showDownloadButton: true,
        downloadButtonLabel: 'Download PDF',
        theme: 'light',
        layout: { padding: '32px' },
      },
      render: (props) => <PdfBlock {...props} />,
    },
    */

  Hero: {
    label: 'Hero',
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow' },
      heading: { type: 'text', label: 'Heading' },
      subheading: { type: 'textarea', label: 'Subheading' },
      ctaLabel: { type: 'text', label: 'Button Label' },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      theme: {
        type: 'radio',
        label: 'Theme',
        options: [
          { label: 'Dark', value: 'dark' },
          { label: 'Light', value: 'light' },
        ],
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.heading}
            {fields.subheading}
            {fields.ctaLabel}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.align}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      eyebrow: 'CMS LAW PLATFORM',
      heading: 'Deploy instantly with Puck Cloud',
      subheading:
        'A modular, purpose-built backend for Puck, designed to get you into production. Use as much of it as you need.',
      ctaLabel: 'Try Puck Cloud',
      align: 'center',
      theme: 'dark',
      layout: { padding: '0px' },
    },
    render: ({ eyebrow, heading, subheading, ctaLabel, align, theme, layout }) => {
      const isDark = theme === 'dark';
      return (
        <section
          className={
            isDark
              ? 'w-full border-b border-neutral-800 bg-neutral-950 text-white'
              : 'w-full border-b border-slate-200 bg-slate-50 text-slate-900'
          }
        >
          <BlockLayout layout={layout} className="mx-auto max-w-7xl px-6 sm:px-8 lg:px-12">
            <div
              className={`mx-auto max-w-3xl space-y-4 py-16 sm:py-24 ${getTextAlignClass(align)}`}
            >
              {eyebrow && (
                <p
                  className={`text-xs font-semibold tracking-widest uppercase ${
                    isDark ? 'text-slate-400' : 'text-slate-500'
                  }`}
                >
                  {eyebrow}
                </p>
              )}
              <h1 className="text-3xl font-bold tracking-tight sm:text-5xl">{heading}</h1>
              <p
                className={`text-base leading-relaxed ${
                  isDark ? 'text-slate-300' : 'text-slate-600'
                }`}
              >
                {subheading}
              </p>
              {ctaLabel && (
                <div className="pt-3">
                  <span
                    className={`inline-flex items-center px-5 py-2.5 text-sm font-semibold ${
                      isDark ? 'bg-white text-slate-950' : 'bg-slate-900 text-white'
                    }`}
                  >
                    {ctaLabel}
                  </span>
                </div>
              )}
            </div>
          </BlockLayout>
        </section>
      );
    },
  },

  Logos: {
    label: 'Logo Strip',
    fields: {
      heading: { type: 'text', label: 'Heading' },
      logos: {
        type: 'array',
        label: 'Partners',
        getItemSummary: (item) => item.name || 'Partner',
        defaultItemProps: { name: 'Partner Firm' },
        arrayFields: {
          name: { type: 'text', label: 'Name' },
        },
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.heading}
            {fields.logos}
          </>
        }
        appearance={fields.layout}
      />
    ),
    defaultProps: {
      heading: 'Trusted by leading global organizations',
      logos: [
        { name: 'LexCorp' },
        { name: 'Apex Legal' },
        { name: 'Vanguard LLP' },
        { name: 'veriTech' },
      ],
      layout: { padding: '32px' },
    },
    render: ({ heading, logos, layout }) => (
      <section className="w-full border-b border-slate-200 bg-white">
        <BlockLayout
          layout={layout}
          className="mx-auto max-w-7xl px-6 py-8 text-center sm:px-8 lg:px-12"
        >
          <p className="text-xs font-semibold tracking-wider text-slate-500 uppercase">{heading}</p>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-8">
            {logos.map((logo, idx) => (
              <span
                key={`${logo.name}-${String(idx)}`}
                className="text-sm font-bold tracking-tight text-slate-400"
              >
                {logo.name}
              </span>
            ))}
          </div>
        </BlockLayout>
      </section>
    ),
  },

  Grid: {
    label: 'Grid',
    fields: {
      items: { type: 'slot' },
      columns: {
        type: 'select',
        label: 'Columns',
        options: [
          { label: '2 Columns', value: 2 },
          { label: '3 Columns', value: 3 },
          { label: '4 Columns', value: 4 },
        ],
      },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={fields.items}
        appearance={
          <>
            {fields.columns}
            {fields.gap}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      columns: 3,
      gap: 16,
      items: [],
      layout: DEFAULT_LAYOUT,
    },
    render: ({ columns, gap, items: Items, layout }) => (
      <BlockLayout layout={layout}>
        <Items
          style={{ gap: `${String(gap)}px` }}
          className={`grid ${getGridColumnsClass(columns)}`}
        />
      </BlockLayout>
    ),
  },

  Flex: {
    label: 'Flex',
    fields: {
      items: { type: 'slot' },
      direction: {
        type: 'radio',
        label: 'Direction',
        options: [
          { label: 'Row', value: 'row' },
          { label: 'Column', value: 'column' },
        ],
      },
      justify: {
        type: 'select',
        label: 'Justify',
        options: [
          { label: 'Start', value: 'start' },
          { label: 'Center', value: 'center' },
          { label: 'Space Between', value: 'between' },
        ],
      },
      gap: { type: 'number', label: 'Gap (px)', min: 0, max: 64 },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={fields.items}
        appearance={
          <>
            {fields.direction}
            {fields.justify}
            {fields.gap}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      direction: 'row',
      justify: 'start',
      gap: 16,
      items: [],
      layout: DEFAULT_LAYOUT,
    },
    render: ({ direction, justify, gap, items: Items, layout }) => {
      const justifyClass =
        justify === 'center'
          ? 'justify-center'
          : justify === 'between'
            ? 'justify-between'
            : 'justify-start';
      const directionClass = direction === 'column' ? 'flex-col' : 'flex-row flex-wrap';

      return (
        <BlockLayout layout={layout}>
          <Items
            style={{ gap: `${String(gap)}px` }}
            className={`flex ${directionClass} ${justifyClass}`}
          />
        </BlockLayout>
      );
    },
  },

  Space: {
    label: 'Space',
    fields: {
      size: {
        type: 'select',
        label: 'Size',
        options: SPACING_OPTIONS,
      },
      direction: {
        type: 'radio',
        label: 'Direction',
        options: [
          { label: 'Vertical', value: 'vertical' },
          { label: 'Horizontal', value: 'horizontal' },
        ],
      },
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        appearance={
          <>
            {fields.size}
            {fields.direction}
          </>
        }
      />
    ),
    defaultProps: {
      size: '24px',
      direction: 'vertical',
    },
    render: ({ size, direction }) => (
      <div
        style={
          direction === 'horizontal'
            ? { width: size, height: '100%', display: 'inline-block' }
            : { height: size, width: '100%' }
        }
      />
    ),
  },

  Heading: {
    label: 'Heading',
    fields: {
      title: { type: 'text', label: 'Title', contentEditable: true },
      level: {
        type: 'select',
        label: 'Level',
        options: [
          { label: 'H1', value: 'h1' },
          { label: 'H2', value: 'h2' },
          { label: 'H3', value: 'h3' },
        ],
      },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={fields.title}
        appearance={
          <>
            {fields.level}
            {fields.align}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      title: 'Section Heading',
      level: 'h2',
      align: 'left',
      layout: DEFAULT_LAYOUT,
    },
    render: ({ title, level, align, layout }) => {
      const alignClass = getTextAlignClass(align);
      return (
        <BlockLayout layout={layout}>
          {level === 'h1' && (
            <h1 className={`text-3xl font-bold text-slate-900 ${alignClass}`}>{title}</h1>
          )}
          {level === 'h2' && (
            <h2 className={`text-2xl font-bold text-slate-900 ${alignClass}`}>{title}</h2>
          )}
          {level === 'h3' && (
            <h3 className={`text-xl font-semibold text-slate-900 ${alignClass}`}>{title}</h3>
          )}
        </BlockLayout>
      );
    },
  },

  Text: {
    label: 'Text',
    fields: {
      content: { type: 'textarea', label: 'Text' },
      size: {
        type: 'select',
        label: 'Size',
        options: [
          { label: 'Small', value: 'sm' },
          { label: 'Medium', value: 'base' },
          { label: 'Large', value: 'lg' },
        ],
      },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      fontFamily: { type: 'select', label: 'Font family', options: FONT_FAMILY_OPTIONS },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={fields.content}
        appearance={
          <>
            {fields.size}
            {fields.align}
            {fields.fontFamily}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      content: 'Insert your text here',
      size: 'base',
      align: 'left',
      fontSizePx: 16,
      fontFamily: '',
      layout: DEFAULT_LAYOUT,
    },
    render: (props) => <InlineTextBlock {...props} />,
  },

  RichText: {
    label: 'Rich Text',
    fields: {
      richtext: { type: 'richtext', label: 'Rich text' },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs content={fields.richtext} appearance={fields.layout} />
    ),
    defaultProps: {
      richtext: '<h2>Rich Text Heading</h2><p>Add formatted body content here.</p>',
      size: 'base',
      align: 'left',
      fontSizeRem: '1rem',
      displayMode: 'block',
      layout: DEFAULT_LAYOUT,
    },
    render: (props) => (
      <InlineTextBlock
        {...props}
        content={props.richtext}
        contentPropName="richtext"
        align={props.align ?? 'left'}
        size={props.size ?? 'base'}
      />
    ),
  },

  Button: {
    label: 'Button',
    fields: {
      label: { type: 'text', label: 'Label', contentEditable: true },
      href: { type: 'text', label: 'URL' },
      variant: {
        type: 'radio',
        label: 'Variant',
        options: [
          { label: 'Primary', value: 'primary' },
          { label: 'Secondary', value: 'secondary' },
          { label: 'Outline', value: 'outline' },
        ],
      },
      align: { type: 'radio', label: 'Alignment', options: ALIGN_OPTIONS },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.label}
            {fields.href}
          </>
        }
        appearance={
          <>
            {fields.variant}
            {fields.align}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      label: 'Try Puck Cloud →',
      href: '#',
      variant: 'primary',
      align: 'center',
      layout: DEFAULT_LAYOUT,
    },
    render: ({ label, href, variant, align, layout }) => {
      const variantClass =
        variant === 'secondary'
          ? 'bg-white text-slate-900 border border-slate-200'
          : variant === 'outline'
            ? 'border border-slate-400 text-slate-900 bg-transparent'
            : 'bg-slate-900 text-white';

      return (
        <BlockLayout layout={layout} className={getTextAlignClass(align)}>
          <a
            href={href}
            onClick={(e) => {
              e.preventDefault();
            }}
            className={`inline-flex items-center px-4 py-2 text-xs font-semibold transition ${variantClass}`}
          >
            {label}
          </a>
        </BlockLayout>
      );
    },
  },

  Map: {
    label: 'Map',
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow' },
      title: { type: 'text', label: 'Title' },
      description: { type: 'textarea', label: 'Description' },
      address: { type: 'textarea', label: 'Address' },
      locationMode: {
        type: 'radio',
        label: 'Location Source',
        options: MAP_LOCATION_MODE_OPTIONS,
      },
      latitude: { type: 'text', label: 'Latitude' },
      longitude: { type: 'text', label: 'Longitude' },
      googleMapsUrl: { type: 'text', label: 'Google Maps URL / Embed' },
      zoom: { type: 'number', label: 'Zoom Level', min: 1, max: 20 },
      height: { type: 'select', label: 'Height', options: MAP_HEIGHT_OPTIONS },
      aspectRatio: { type: 'select', label: 'Aspect Ratio', options: MAP_ASPECT_RATIO_OPTIONS },
      showDirectionsButton: {
        type: 'radio',
        label: 'Directions Button',
        options: [
          { label: 'Show', value: true },
          { label: 'Hide', value: false },
        ],
      },
      directionsButtonLabel: { type: 'text', label: 'Button Label' },
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.title}
            {fields.description}
            {fields.address}
            {fields.locationMode}
            {fields.latitude}
            {fields.longitude}
            {fields.googleMapsUrl}
            {fields.directionsButtonLabel}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.height}
            {fields.aspectRatio}
            {fields.zoom}
            {fields.showDirectionsButton}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: {
      title: 'Office Location',
      eyebrow: 'VISIT US',
      description: 'Visit our law firm headquarters for in-person consultation and case reviews.',
      address: '123 Legal Avenue, Suite 400, New York, NY 10001',
      locationMode: 'coordinates',
      latitude: 40.7128,
      longitude: -74.006,
      googleMapsUrl: '',
      zoom: 15,
      height: 'md',
      aspectRatio: '16/9',
      showDirectionsButton: true,
      directionsButtonLabel: 'Get Directions',
      theme: 'light',
      layout: { padding: '48px' },
    },
    render: (props) => <MapBlock {...props} />,
  },

  FooterSimple: {
    label: 'Footer Simple',
    fields: {
      logoText: { type: 'text', label: 'Logo Text' },
      logoUrl: { type: 'text', label: 'Logo URL' },
      brandSubtitle: { type: 'text', label: 'Tagline' },
      description: { type: 'textarea', label: 'Description' },
      socialLinks: footerSocialLinksField,
      contactTitle: { type: 'text', label: 'Contact Heading' },
      address: { type: 'textarea', label: 'Address' },
      phone: { type: 'text', label: 'Phone' },
      email: { type: 'text', label: 'Email' },
      linkColumns: footerLinkColumnsField,
      copyrightNotice: { type: 'text', label: 'Copyright' },
      bottomLinks: footerBottomLinksField,
      theme: {
        type: 'radio',
        label: 'Theme',
        options: MAP_THEME_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.logoText}
            {fields.logoUrl}
            {fields.brandSubtitle}
            {fields.description}
            {fields.socialLinks}
            {fields.contactTitle}
            {fields.address}
            {fields.phone}
            {fields.email}
            {fields.linkColumns}
            {fields.copyrightNotice}
            {fields.bottomLinks}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_FOOTER_SIMPLE_DATA,
    render: (props) => <FooterSimple {...props} />,
  },

  Footer2: {
    label: 'Footer Newsletter',
    fields: {
      logoText: { type: 'text', label: 'Logo Text' },
      logoUrl: { type: 'text', label: 'Logo URL' },
      brandSubtitle: { type: 'text', label: 'Tagline' },
      description: { type: 'textarea', label: 'Description' },
      newsletterHeading: { type: 'text', label: 'Newsletter Heading' },
      newsletterDescription: { type: 'textarea', label: 'Newsletter Description' },
      newsletterPlaceholder: { type: 'text', label: 'Email Placeholder' },
      newsletterButtonText: { type: 'text', label: 'Button Label' },
      ...createFormButtonActionFields(),
      linkColumns: footerLinkColumnsField,
      contactTitle: { type: 'text', label: 'Contact Heading' },
      address: { type: 'textarea', label: 'Address' },
      phone: { type: 'text', label: 'Phone' },
      email: { type: 'text', label: 'Email' },
      socialLinks: footerSocialLinksField,
      copyrightNotice: { type: 'text', label: 'Copyright' },
      bottomLinks: footerBottomLinksField,
      theme: {
        type: 'radio',
        label: 'Theme',
        options: MAP_THEME_OPTIONS,
      },
      showNewsletter: {
        type: 'radio',
        label: 'Newsletter Strip',
        options: [
          { label: 'Show', value: true },
          { label: 'Hide', value: false },
        ],
      },
      showBackToTop: {
        type: 'radio',
        label: 'Back to Top',
        options: [
          { label: 'Show', value: true },
          { label: 'Hide', value: false },
        ],
      },
      layout: layoutField,
    },
    resolveFields: (data, { fields }) =>
      resolveFormButtonActionFields(
        fields,
        data.props.submitMode,
        data.props.showNewsletter !== false
      ),
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.logoText}
            {fields.logoUrl}
            {fields.brandSubtitle}
            {fields.description}
            {fields.newsletterHeading}
            {fields.newsletterDescription}
            {fields.newsletterPlaceholder}
            {fields.newsletterButtonText}
            {fields.submitMode}
            {fields.actionType}
            {fields.redirectUrl}
            {fields.linkColumns}
            {fields.contactTitle}
            {fields.address}
            {fields.phone}
            {fields.email}
            {fields.socialLinks}
            {fields.copyrightNotice}
            {fields.bottomLinks}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.showNewsletter}
            {fields.showBackToTop}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_FOOTER_2_DATA,
    render: (props) => <Footer2 {...props} />,
  },

  CTA1: {
    label: 'CTA Banner',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      actionType: { type: 'radio', label: 'Action Mode', options: CTA_ACTION_TYPE_OPTIONS },
      eyebrow: { type: 'text', label: 'Eyebrow' },
      heading: { type: 'text', label: 'Heading' },
      description: { type: 'textarea', label: 'Description' },
      newsletterPlaceholder: { type: 'text', label: 'Email Placeholder' },
      newsletterButtonText: { type: 'text', label: 'Submit Label' },
      newsletterButtonVariant: {
        type: 'select',
        label: 'Button Variant',
        options: CTA_BUTTON_VARIANT_OPTIONS,
      },
      disclaimer: { type: 'text', label: 'Disclaimer' },
      primaryButton: createCTAButtonField('Primary Button'),
      secondaryButton: createCTAButtonField('Secondary Button'),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.heading}
            {fields.description}
            {fields.newsletterPlaceholder}
            {fields.newsletterButtonText}
            {fields.disclaimer}
            {fields.primaryButton}
            {fields.secondaryButton}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.actionType}
            {fields.newsletterButtonVariant}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_CTA1_DATA,
    render: (props) => <CTA1 {...props} />,
  },

  CTA2: {
    label: 'CTA Split',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      badge: { type: 'text', label: 'Badge' },
      heading: { type: 'text', label: 'Heading' },
      description: { type: 'textarea', label: 'Description' },
      features: ctaFeaturesField,
      primaryButton: createCTAButtonField('Primary Button'),
      secondaryButton: createCTAButtonField('Secondary Button'),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.badge}
            {fields.heading}
            {fields.description}
            {fields.features}
            {fields.primaryButton}
            {fields.secondaryButton}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_CTA2_DATA,
    render: (props) => <CTA2 {...props} />,
  },

  FAQ1: {
    label: 'FAQ Centered',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      eyebrow: { type: 'text', label: 'Eyebrow' },
      heading: { type: 'text', label: 'Heading' },
      description: { type: 'textarea', label: 'Description' },
      items: faqItemsField,
      defaultOpenIndex: {
        type: 'number',
        label: 'Default Open Index',
        min: -1,
      },
      allowMultipleOpen: {
        type: 'radio',
        label: 'Open Mode',
        options: FAQ_ALLOW_MULTIPLE_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.heading}
            {fields.description}
            {fields.items}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.allowMultipleOpen}
            {fields.defaultOpenIndex}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_FAQ1_DATA,
    render: (props) => <FAQ1 {...props} />,
  },

  FAQ2: {
    label: 'FAQ Split',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      badge: { type: 'text', label: 'Badge' },
      heading: { type: 'text', label: 'Heading' },
      description: { type: 'textarea', label: 'Description' },
      items: faqItemsField,
      contactCta: faqContactCtaField,
      defaultOpenIndex: {
        type: 'number',
        label: 'Default Open Index',
        min: -1,
      },
      allowMultipleOpen: {
        type: 'radio',
        label: 'Open Mode',
        options: FAQ_ALLOW_MULTIPLE_OPTIONS,
      },
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.badge}
            {fields.heading}
            {fields.description}
            {fields.items}
            {fields.contactCta}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.allowMultipleOpen}
            {fields.defaultOpenIndex}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_FAQ2_DATA,
    render: (props) => <FAQ2 {...props} />,
  },

  Stats1: {
    label: 'Stats Strip',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      items: statItemsField,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={fields.items}
        appearance={
          <>
            {fields.theme}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_STATS1_DATA,
    render: (props) => <Stats1 {...props} />,
  },

  Stats2: {
    label: 'Stats Cards',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      items: statItemsField,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={fields.items}
        appearance={
          <>
            {fields.theme}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_STATS2_DATA,
    render: (props) => <Stats2 {...props} />,
  },

  Feature1: {
    label: 'Features Grid',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      eyebrow: { type: 'text', label: 'Eyebrow' },
      heading: { type: 'text', label: 'Heading' },
      description: { type: 'textarea', label: 'Description' },
      columns: { type: 'radio', label: 'Columns', options: FEATURE_COLUMNS_OPTIONS },
      cardMode: { type: 'radio', label: 'Card Style', options: FEATURE_CARD_MODE_OPTIONS },
      items: featureItemsField,
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.heading}
            {fields.description}
            {fields.items}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.columns}
            {fields.cardMode}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_FEATURE1_DATA,
    render: (props) => <Feature1 {...props} />,
  },

  Feature2: {
    label: 'Features Split',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      badge: { type: 'text', label: 'Badge' },
      heading: { type: 'text', label: 'Heading' },
      description: { type: 'textarea', label: 'Description' },
      items: featureItemsField,
      mediaPosition: {
        type: 'radio',
        label: 'Media Position',
        options: FEATURE_MEDIA_POSITION_OPTIONS,
      },
      imageUrl: { type: 'text', label: 'Image URL' },
      imageAlt: { type: 'text', label: 'Image Alt Text' },
      ctaButton: createCTAButtonField('CTA Button'),
      layout: layoutField,
    },
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.badge}
            {fields.heading}
            {fields.description}
            {fields.items}
            {fields.ctaButton}
            {fields.imageUrl}
            {fields.imageAlt}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.mediaPosition}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_FEATURE2_DATA,
    render: (props) => <Feature2 {...props} />,
  },

  Contact1: {
    label: 'Contact Form',
    fields: {
      theme: { type: 'radio', label: 'Theme', options: MAP_THEME_OPTIONS },
      eyebrow: { type: 'text', label: 'Eyebrow' },
      heading: { type: 'text', label: 'Heading' },
      description: { type: 'textarea', label: 'Description' },
      nameLabel: { type: 'text', label: 'Name Label' },
      emailLabel: { type: 'text', label: 'Email Label' },
      subjectLabel: { type: 'text', label: 'Subject Label (Optional)' },
      messageLabel: { type: 'text', label: 'Message Label' },
      submitLabel: { type: 'text', label: 'Submit Label' },
      ...createFormButtonActionFields(),
      successMessage: { type: 'textarea', label: 'Success Message' },
      errorMessage: { type: 'textarea', label: 'Error Message' },
      layout: layoutField,
    },
    resolveFields: (data, { fields }) =>
      resolveFormButtonActionFields(fields, data.props.submitMode),
    renderFields: ({ fields }) => (
      <FieldTabs
        content={
          <>
            {fields.eyebrow}
            {fields.heading}
            {fields.description}
            {fields.nameLabel}
            {fields.emailLabel}
            {fields.subjectLabel}
            {fields.messageLabel}
            {fields.submitLabel}
            {fields.submitMode}
            {fields.actionType}
            {fields.redirectUrl}
            {fields.successMessage}
            {fields.errorMessage}
          </>
        }
        appearance={
          <>
            {fields.theme}
            {fields.layout}
          </>
        }
      />
    ),
    defaultProps: DEFAULT_CONTACT1_DATA,
    render: (props) => <Contact1 {...props} />,
  },
};

const templateNavigationLinksField: ArrayField<TemplateNavigationLink[]> = {
  type: 'array',
  label: 'Navigation Links',
  getItemSummary: (item) => item.label || 'Link',
  defaultItemProps: { id: 'new-link', label: 'New Link', href: '#' },
  arrayFields: {
    label: { type: 'text', label: 'Label', contentEditable: true },
    href: { type: 'text', label: 'Link' },
  },
};

const templatePracticeAreasField: ArrayField<TemplatePracticeArea[]> = {
  type: 'array',
  label: 'Practice Areas',
  getItemSummary: (item) => item.label || 'Practice Area',
  defaultItemProps: { id: 'new-practice', number: '01', label: 'Practice Area', href: '#' },
  arrayFields: {
    number: { type: 'text', label: 'Number', contentEditable: true },
    label: { type: 'text', label: 'Label', contentEditable: true },
    href: { type: 'text', label: 'Link' },
  },
};

type TemplateBulletItem = string | { id?: string; text?: string; label?: string };

const templateBulletsField: CustomField<TemplateBulletItem[] | undefined> = {
  type: 'custom',
  label: 'Mandate Bullets (one per line)',
  render: ({ value, onChange, readOnly }) => {
    const lines = Array.isArray(value)
      ? value.map((entry) =>
          typeof entry === 'string' ? entry : (entry.text ?? entry.label ?? '')
        )
      : [];
    return (
      <div className="space-y-1.5 py-1">
        <label className="block text-xs font-semibold text-slate-700">
          Mandate Bullets (one per line)
        </label>
        <textarea
          rows={4}
          value={lines.join('\n')}
          readOnly={readOnly}
          onChange={(e) => {
            const next = e.target.value.split('\n').map((line) => line.replace(/\r$/, ''));
            onChange(next);
          }}
          placeholder="Enter one bullet point per line..."
          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-hidden"
        />
      </div>
    );
  },
};

const templatePracticeDetailsField: ArrayField<TemplatePracticeDetail[]> = {
  type: 'array',
  label: 'Practice Details',
  getItemSummary: (item) =>
    item.number && item.title ? `${item.number} — ${item.title}` : item.title || 'Practice Area',
  defaultItemProps: {
    id: 'new-practice',
    number: '01',
    title: 'Practice Area',
    description: 'Describe scope of practice.',
    bullets: [],
  },
  arrayFields: {
    number: { type: 'text', label: 'Number', contentEditable: true },
    title: { type: 'text', label: 'Title', contentEditable: true },
    subtitle: { type: 'text', label: 'Subtitle', contentEditable: true },
    metaLabel: { type: 'text', label: 'Framework Label', contentEditable: true },
    metaText: { type: 'textarea', label: 'Statutory Framework', contentEditable: true },
    description: { type: 'textarea', label: 'Description', contentEditable: true },
    secondaryDescription: {
      type: 'textarea',
      label: 'Additional Description',
      contentEditable: true,
    },
    detailHeading: { type: 'text', label: 'Details Heading', contentEditable: true },
    bullets: templateBulletsField,
    sideMetaLabel: { type: 'text', label: 'Lead Label', contentEditable: true },
    sideMetaValue: { type: 'text', label: 'Practice Lead', contentEditable: true },
    actionLabel: { type: 'text', label: 'Action Label', contentEditable: true },
    actionHref: { type: 'text', label: 'Action Link' },
    anchorId: { type: 'text', label: 'Anchor ID' },
  },
};

const templateFaqCategoriesField: ArrayField<TemplateFAQCategory[]> = {
  type: 'array',
  label: 'Categories',
  getItemSummary: (item) => item.label || 'Category',
  defaultItemProps: { id: 'new-category', label: 'New Category', description: '' },
  arrayFields: {
    id: { type: 'text', label: 'Category ID' },
    label: { type: 'text', label: 'Label', contentEditable: true },
    description: { type: 'textarea', label: 'Description', contentEditable: true },
  },
};

const templateFaqItemsField: ArrayField<TemplateFAQItem[]> = {
  type: 'array',
  label: 'Questions',
  getItemSummary: (item) => item.title || 'Question',
  defaultItemProps: { id: 'new-question', categoryId: '', title: 'Question', body: 'Answer' },
  arrayFields: {
    categoryId: { type: 'text', label: 'Category ID' },
    title: { type: 'text', label: 'Question', contentEditable: true },
    body: { type: 'textarea', label: 'Answer', contentEditable: true },
    metaLabel: { type: 'text', label: 'Reference Label', contentEditable: true },
    metaValue: { type: 'text', label: 'Reference', contentEditable: true },
  },
};

const templateSimpleFaqItemsField: ArrayField<TemplatePracticeDetail[]> = {
  type: 'array',
  label: 'FAQ Items',
  getItemSummary: (item) => item.title || 'FAQ Item',
  defaultItemProps: {
    id: 'new-faq',
    title: 'New question?',
    description: 'Provide a clear and concise answer.',
  },
  arrayFields: {
    title: { type: 'text', label: 'Question', contentEditable: true },
    description: { type: 'textarea', label: 'Answer', contentEditable: true },
  },
};

const templateStringLinesField = (
  label: string,
  placeholder: string
): CustomField<string[] | undefined> => ({
  type: 'custom',
  label,
  render: ({ value, onChange, readOnly }) => {
    const lines = Array.isArray(value)
      ? value.filter((item): item is string => typeof item === 'string')
      : [];
    return (
      <div className="space-y-1.5 py-1">
        <label className="block text-xs font-semibold text-slate-700">{label}</label>
        <textarea
          rows={4}
          value={lines.join('\n')}
          readOnly={readOnly}
          onChange={(e) => {
            const next = e.target.value.split('\n').map((line) => line.replace(/\r$/, ''));
            onChange(next);
          }}
          placeholder={placeholder}
          className="w-full rounded-md border border-slate-300 bg-white px-2.5 py-1.5 text-xs leading-relaxed text-slate-800 placeholder:text-slate-400 focus:border-slate-900 focus:outline-hidden"
        />
      </div>
    );
  },
});

const templateContainerBgStyleField: CustomField<Record<string, string | number> | undefined> = {
  type: 'custom',
  label: 'Background Image',
  render: ({ value, onChange, readOnly }) => {
    const currentStyle = value ?? {};
    const rawBg =
      typeof currentStyle.backgroundImage === 'string' ? currentStyle.backgroundImage : '';
    const extractedUrl = rawBg.replace(/^url\((['"]?)(.*?)\1\)$/i, '$2');
    return (
      <MediaUploadInput
        label="Background Image"
        mediaType="image"
        value={extractedUrl}
        readOnly={readOnly}
        placeholder="https://..."
        onChange={(nextUrl) => {
          onChange({
            ...currentStyle,
            backgroundImage: nextUrl.trim() ? `url(${nextUrl.trim()})` : '',
          });
        }}
      />
    );
  },
};

const templateTeamMembersField: ArrayField<TemplateTeamMember[]> = {
  type: 'array',
  label: 'Team Members',
  getItemSummary: (item) => item.name || 'Team Member',
  defaultItemProps: {
    id: 'new-member',
    name: 'Senior Counsel',
    role: 'Partner',
    specialty: 'Corporate & Commercial Law',
    subtitleTag: 'TEAM',
    image: '',
    socials: [
      { platform: 'linkedin', href: 'https://linkedin.com' },
      { platform: 'twitter', href: 'https://twitter.com' },
    ],
  },
  arrayFields: {
    name: { type: 'text', label: 'Name', contentEditable: true },
    role: { type: 'text', label: 'Role', contentEditable: true },
    specialty: { type: 'text', label: 'Specialty', contentEditable: true },
    subtitleTag: { type: 'text', label: 'Tag' },
    image: createMediaUploadField({
      label: 'Portrait Image',
      mediaType: 'image',
      placeholder: 'https://...',
    }),
    socials: {
      type: 'array',
      label: 'Social Links',
      getItemSummary: (item) => item.platform,
      defaultItemProps: {
        platform: 'linkedin',
        href: 'https://linkedin.com',
      },
      arrayFields: {
        platform: {
          type: 'select',
          label: 'Platform',
          options: SOCIAL_PLATFORM_OPTIONS,
        },
        href: { type: 'text', label: 'Profile URL' },
      },
    },
  },
};

const templateSkillsField: ArrayField<TemplateSkillItem[]> = {
  type: 'array',
  label: 'Skill Bars',
  getItemSummary: (item) => (item.name ? `${item.name} (${String(item.percent)}%)` : 'Skill'),
  defaultItemProps: {
    name: 'Corporate Advisory',
    percent: 90,
  },
  arrayFields: {
    name: { type: 'text', label: 'Skill Name', contentEditable: true },
    percent: { type: 'number', label: 'Percentage (0-100)', min: 0, max: 100 },
  },
};

const templateCaseStudiesField: ArrayField<TemplateCaseStudyItem[]> = {
  type: 'array',
  label: 'Case Studies',
  getItemSummary: (item) => item.title || 'Case Study',
  defaultItemProps: {
    id: 'new-case',
    title: 'Cross-Border M&A Restructuring',
    image: '',
    href: '#cases',
  },
  arrayFields: {
    title: { type: 'text', label: 'Title', contentEditable: true },
    image: createMediaUploadField({
      label: 'Image',
      mediaType: 'image',
      placeholder: 'https://...',
    }),
    href: { type: 'text', label: 'Link URL' },
  },
};

const templateTestimonialsField: ArrayField<TemplateTestimonialItem[]> = {
  type: 'array',
  label: 'Testimonials',
  getItemSummary: (item) => item.author || 'Testimonial',
  defaultItemProps: {
    id: 'new-testimonial',
    quote: 'Strategic counsel and exemplary representation across complex legal matters.',
    author: 'Client Name',
    role: 'Managing Director',
  },
  arrayFields: {
    quote: { type: 'textarea', label: 'Quote', contentEditable: true },
    author: { type: 'text', label: 'Author', contentEditable: true },
    role: { type: 'text', label: 'Role / Organization', contentEditable: true },
  },
};

const templateArticlesField: ArrayField<TemplateArticleItem[]> = {
  type: 'array',
  label: 'Articles',
  getItemSummary: (item) => item.title || 'Article',
  defaultItemProps: {
    id: 'new-article',
    title: 'Key Regulatory Developments in Corporate Governance',
    date: 'JANUARY 15, 2026',
    author: 'LEGAL RESEARCH DESK',
    image: '',
    href: '#news',
  },
  arrayFields: {
    title: { type: 'text', label: 'Title', contentEditable: true },
    date: { type: 'text', label: 'Date', contentEditable: true },
    author: { type: 'text', label: 'Author', contentEditable: true },
    image: createMediaUploadField({
      label: 'Thumbnail Image',
      mediaType: 'image',
      placeholder: 'https://...',
    }),
    href: { type: 'text', label: 'Article Link' },
  },
};

const templateNodeComponents: PuckConfig['components'] = {
  NavHeader: {
    label: 'Template Navigation',
    inline: true,
    fields: {
      brandTitle: { type: 'text', label: 'Brand', contentEditable: true },
      brandSubtitle: { type: 'text', label: 'Subtitle', contentEditable: true },
      brandSecondarySubtitle: { type: 'text', label: 'Secondary Subtitle', contentEditable: true },
      brandLogo: createMediaUploadField({
        label: 'Brand Logo (Optional)',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
      brandHref: { type: 'text', label: 'Brand Link' },
      links: templateNavigationLinksField,
      ctaLabel: { type: 'text', label: 'CTA Label', contentEditable: true },
      ctaHref: { type: 'text', label: 'CTA Link' },
      mobileCtaLabel: { type: 'text', label: 'Mobile CTA Label' },
      mobileFooterLine1: { type: 'text', label: 'Mobile Address' },
      mobileFooterLine2: { type: 'text', label: 'Mobile Phone' },
    },
    defaultProps: {},
    render: (props) => <TemplateNodeView node={{ type: 'NavHeader', props }} />,
  },
  Container: {
    label: 'Template Section',
    inline: true,
    fields: {
      content: { type: 'slot' },
      as: {
        type: 'select',
        label: 'HTML Element',
        options: [
          { label: 'Section', value: 'section' },
          { label: 'Article', value: 'article' },
          { label: 'Aside', value: 'aside' },
          { label: 'Blockquote', value: 'blockquote' },
          { label: 'Description', value: 'dd' },
          { label: 'Description List', value: 'dl' },
          { label: 'Div', value: 'div' },
          { label: 'Header', value: 'header' },
          { label: 'Footer', value: 'footer' },
          { label: 'Main', value: 'main' },
          { label: 'Navigation', value: 'nav' },
          { label: 'List Item', value: 'li' },
          { label: 'Ordered List', value: 'ol' },
          { label: 'Unordered List', value: 'ul' },
          { label: 'Span', value: 'span' },
          { label: 'Term', value: 'dt' },
        ],
      },
      anchorId: { type: 'text', label: 'Anchor ID' },
      ariaLabel: { type: 'text', label: 'Accessible Label' },
      className: { type: 'text', label: 'CSS Classes' },
    },
    resolveFields: (data, { fields }) => {
      const styleObj = data.props.style;
      if (styleObj && 'backgroundImage' in styleObj) {
        return {
          ...fields,
          style: templateContainerBgStyleField,
        };
      }
      return fields;
    },
    defaultProps: {
      as: 'div',
      content: [],
    },
    render: (props) => <TemplateNodeView node={{ type: 'Container', props }} />,
  },
  TextNode: {
    label: 'Template Text',
    inline: true,
    fields: {
      content: { type: 'slot' },
      tag: {
        type: 'select',
        label: 'HTML Element',
        options: [
          { label: 'Paragraph', value: 'p' },
          { label: 'Heading 1', value: 'h1' },
          { label: 'Heading 2', value: 'h2' },
          { label: 'Heading 3', value: 'h3' },
          { label: 'Heading 4', value: 'h4' },
          { label: 'Span', value: 'span' },
          { label: 'Div', value: 'div' },
          { label: 'List Item', value: 'li' },
          { label: 'Description', value: 'dd' },
          { label: 'Term', value: 'dt' },
        ],
      },
      text: { type: 'textarea', label: 'Text', contentEditable: true },
      anchorId: { type: 'text', label: 'Anchor ID' },
      className: { type: 'text', label: 'CSS Classes' },
    },
    resolveFields: (data, { fields }) => {
      const hasSlotChildren =
        data.props.text === undefined &&
        Array.isArray(data.props.content) &&
        data.props.content.length > 0;
      if (hasSlotChildren) {
        const restFields = { ...fields };
        delete restFields.text;
        return restFields;
      }
      if (data.props.ariaHidden === true && data.props.text === '') {
        return {
          ...fields,
          text: { type: 'text', label: 'Text', contentEditable: false },
        };
      }
      return fields;
    },
    resolveData: (data, { trigger }) => {
      if (
        trigger === 'insert' &&
        data.props.text === undefined &&
        (!Array.isArray(data.props.content) || data.props.content.length === 0)
      ) {
        return {
          ...data,
          props: {
            ...data.props,
            tag: data.props.tag ?? 'p',
            text: 'New text',
          },
        };
      }
      return data;
    },
    defaultProps: {},
    render: (props) => <TemplateNodeView node={{ type: 'TextNode', props }} />,
  },
  LinkNode: {
    label: 'Template Link',
    inline: true,
    fields: {
      content: { type: 'slot' },
      text: { type: 'text', label: 'Label', contentEditable: true },
      href: { type: 'text', label: 'Link URL' },
      arrow: {
        type: 'select',
        label: 'Arrow Icon',
        options: [
          { label: 'None', value: 'none' },
          { label: 'Right (→)', value: 'right' },
          { label: 'Up-Right (↗)', value: 'up-right' },
        ],
      },
      external: {
        type: 'radio',
        label: 'Open in New Tab',
        options: BOOLEAN_RADIO_OPTIONS,
      },
      className: { type: 'text', label: 'CSS Classes' },
    },
    resolveFields: (data, { fields }) => {
      const hasSlotChildren =
        data.props.text === undefined &&
        Array.isArray(data.props.content) &&
        data.props.content.length > 0;
      if (hasSlotChildren) {
        const restFields = { ...fields };
        delete restFields.text;
        return restFields;
      }
      return fields;
    },
    resolveData: (data, { trigger }) => {
      if (
        trigger === 'insert' &&
        data.props.text === undefined &&
        (!Array.isArray(data.props.content) || data.props.content.length === 0)
      ) {
        return {
          ...data,
          props: {
            ...data.props,
            text: 'Link label',
            href: data.props.href ?? '#',
          },
        };
      }
      return data;
    },
    defaultProps: {},
    render: (props) => <TemplateNodeView node={{ type: 'LinkNode', props }} />,
  },
  ImageNode: {
    label: 'Template Image',
    inline: true,
    fields: {
      src: createMediaUploadField({
        label: 'Image',
        mediaType: 'image',
        placeholder: '/images/banner.jpeg or https://...',
      }),
      alt: { type: 'text', label: 'Alt Text' },
      imageClassName: { type: 'text', label: 'Image CSS Classes' },
      wrapperClassName: { type: 'text', label: 'Wrapper CSS Classes' },
    },
    defaultProps: {},
    render: (props) => <TemplateNodeView node={{ type: 'ImageNode', props }} />,
  },
  OrbitalShowcase: {
    label: 'Template Practice Areas',
    inline: true,
    fields: {
      centerTopLabel: { type: 'text', label: 'Center Label', contentEditable: true },
      centerMainLabel: { type: 'textarea', label: 'Center Heading', contentEditable: true },
      centerHref: { type: 'text', label: 'Center Link' },
      mobileViewAllLabel: { type: 'text', label: 'Mobile View All Label', contentEditable: true },
      items: templatePracticeAreasField,
    },
    defaultProps: {},
    render: (props) => <TemplateNodeView node={{ type: 'OrbitalShowcase', props }} />,
  },
  AccordionList: {
    label: 'Template Practice Details / FAQs',
    inline: true,
    fields: {
      defaultExpandedId: { type: 'text', label: 'Default Expanded Item ID' },
      expandLabel: { type: 'text', label: 'Expand Button Label' },
      collapseLabel: { type: 'text', label: 'Collapse Button Label' },
      inlineSidePrefix: { type: 'text', label: 'Lead Prefix' },
      items: templatePracticeDetailsField,
    },
    resolveFields: (data, { fields }) => {
      const classes = data.props.styles?.classes;
      const isPracticeDetail = Boolean(classes?.articleGrid || classes?.toggleButton);
      if (!isPracticeDetail) {
        return {
          defaultExpandedId: { type: 'text', label: 'Default Expanded Item ID' },
          items: templateSimpleFaqItemsField,
        };
      }
      return fields;
    },
    defaultProps: {},
    render: (props) => <TemplateNodeView node={{ type: 'AccordionList', props }} />,
  },
  TabbedAccordion: {
    label: 'Template Categorized FAQs',
    inline: true,
    fields: {
      filterHeading: { type: 'text', label: 'Filter Heading', contentEditable: true },
      scopeHeading: { type: 'text', label: 'Scope Heading', contentEditable: true },
      categories: templateFaqCategoriesField,
      items: templateFaqItemsField,
      noticeStrongText: { type: 'text', label: 'Notice Heading', contentEditable: true },
      noticeBodyText: { type: 'textarea', label: 'Notice', contentEditable: true },
    },
    defaultProps: {},
    render: (props) => <TemplateNodeView node={{ type: 'TabbedAccordion', props }} />,
  },
  VideoFeatureCard: {
    label: 'Template Video Card',
    inline: true,
    fields: {
      posterSrc: createMediaUploadField({
        label: 'Poster Image',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
      posterAlt: { type: 'text', label: 'Poster Alt Text' },
      videoUrl: {
        type: 'text',
        label: 'Video / Embed URL',
        placeholder: 'https://www.youtube-nocookie.com/embed/...',
      },
      videoTitle: { type: 'text', label: 'Video Title' },
      playIconSrc: createMediaUploadField({
        label: 'Custom Play Icon (Optional)',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
      wrapperClassName: { type: 'text', label: 'Wrapper CSS Classes' },
    },
    defaultProps: {
      posterSrc: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      posterAlt: 'Law Firm Video Overview',
      videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1',
      videoTitle: 'Law Firm Overview',
      wrapperClassName:
        'relative w-full aspect-[6/5] sm:min-h-[460px] lg:min-h-[500px] rounded-[4px] overflow-hidden shadow-xl group',
    },
    render: (props) => <TemplateNodeView node={{ type: 'VideoFeatureCard', props }} />,
  },
  ReviewVideoBanner: {
    label: 'Template Video Review Banner',
    inline: true,
    fields: {
      heading: { type: 'text', label: 'Heading', contentEditable: true },
      description: { type: 'textarea', label: 'Description', contentEditable: true },
      backgroundImage: createMediaUploadField({
        label: 'Background Image',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
      floatingBoxImage: createMediaUploadField({
        label: 'Floating Banner Image',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
      videoUrl: {
        type: 'text',
        label: 'Video / Embed URL',
        placeholder: 'https://www.youtube-nocookie.com/embed/...',
      },
      playIconImage: createMediaUploadField({
        label: 'Custom Play Icon (Optional)',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
    },
    defaultProps: {
      heading: 'Reviews From Our Clients',
      description:
        'We provide strategic corporate governance and litigation counsel tailored to complex legal matters.',
      backgroundImage: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      floatingBoxImage: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1',
    },
    render: (props) => <TemplateNodeView node={{ type: 'ReviewVideoBanner', props }} />,
  },
  ConsultationForm: {
    label: 'Template Consultation Form',
    inline: true,
    fields: {
      heading: { type: 'text', label: 'Heading', contentEditable: true },
      description: { type: 'textarea', label: 'Description', contentEditable: true },
      backgroundImage: createMediaUploadField({
        label: 'Background Image',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
      namePlaceholder: { type: 'text', label: 'Name Placeholder' },
      phonePlaceholder: { type: 'text', label: 'Phone Placeholder' },
      practiceOptions: templateStringLinesField(
        'Practice Area Options (one per line)',
        'Corporate & Foreign Investment\nReal Estate & Land Law\nBanking & Financial Law'
      ),
      emailPlaceholder: { type: 'text', label: 'Email Placeholder' },
      messagePlaceholder: { type: 'text', label: 'Message Placeholder' },
      submitLabel: { type: 'text', label: 'Submit Button Label', contentEditable: true },
      ...createFormButtonActionFields(),
      successHeading: { type: 'text', label: 'Success Heading' },
      successMessage: { type: 'textarea', label: 'Success Message' },
      resetLabel: { type: 'text', label: 'Reset Button Label' },
      anchorId: { type: 'text', label: 'Anchor ID' },
    },
    resolveFields: (data, { fields }) =>
      resolveFormButtonActionFields(fields, data.props.submitMode),
    defaultProps: {
      anchorId: 'consultation',
      theme: 'dark',
      backgroundImage: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      heading: 'Free Consultation',
      description:
        'Speak directly with our senior attorneys regarding your corporate, regulatory, or litigation matter.',
      namePlaceholder: 'Name*',
      phonePlaceholder: 'Phone*',
      practiceOptions: [
        'Corporate & Foreign Investment (FDI)',
        'Real Estate & Land Law',
        'Banking & Financial Law',
      ],
      emailPlaceholder: 'Email*',
      messagePlaceholder: 'Message*',
      submitLabel: 'SUBMIT NOW',
      submitMode: 'action',
      actionType: 'contact',
      redirectUrl: '',
      successHeading: 'Consultation Request Sent',
      successMessage:
        'Thank you for contacting us. One of our senior legal counselors will review your inquiry shortly.',
      resetLabel: 'Submit Another Inquiry',
    },
    render: (props) => <TemplateNodeView node={{ type: 'ConsultationForm', props }} />,
  },
  TeamGrid: {
    label: 'Template Team Grid',
    inline: true,
    fields: {
      members: templateTeamMembersField,
    },
    defaultProps: {
      members: [
        {
          id: 'member-1',
          name: 'James Milner',
          role: 'Managing Partner',
          specialty: 'Corporate & Securities Law',
          subtitleTag: 'TEAM',
          image: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
          socials: [
            { platform: 'linkedin', href: 'https://linkedin.com' },
            { platform: 'twitter', href: 'https://twitter.com' },
          ],
        },
      ],
    },
    render: (props) => <TemplateNodeView node={{ type: 'TeamGrid', props }} />,
  },
  SkillBars: {
    label: 'Template Skill Bars',
    inline: true,
    fields: {
      heading: { type: 'text', label: 'Heading', contentEditable: true },
      description: { type: 'textarea', label: 'Description', contentEditable: true },
      skills: templateSkillsField,
    },
    defaultProps: {
      heading: 'Firm Capabilities',
      description: 'Decades of specialized corporate advisory and appellate litigation practice.',
      skills: [
        { name: 'Practice Area', percent: 85 },
        { name: 'Client Satisfaction', percent: 98 },
        { name: 'Successful Mandates', percent: 92 },
      ],
    },
    render: (props) => <TemplateNodeView node={{ type: 'SkillBars', props }} />,
  },
  CaseStudiesCarousel: {
    label: 'Template Case Studies',
    inline: true,
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow', contentEditable: true },
      heading: { type: 'text', label: 'Heading', contentEditable: true },
      items: templateCaseStudiesField,
      anchorId: { type: 'text', label: 'Anchor ID' },
    },
    defaultProps: {
      anchorId: 'cases',
      eyebrow: 'OUR WORKS',
      heading: 'Case Studies',
      items: [
        {
          id: 'case-1',
          title: 'Corporate Governance Restructuring',
          image: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
          href: '#cases',
        },
        {
          id: 'case-2',
          title: 'Cross-Border Joint Venture Advisory',
          image: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
          href: '#cases',
        },
        {
          id: 'case-3',
          title: 'Commercial Arbitration Defense',
          image: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
          href: '#cases',
        },
      ],
    },
    render: (props) => <TemplateNodeView node={{ type: 'CaseStudiesCarousel', props }} />,
  },
  TestimonialCarousel: {
    label: 'Template Testimonials',
    inline: true,
    fields: {
      eyebrow: { type: 'text', label: 'Eyebrow', contentEditable: true },
      heading: { type: 'text', label: 'Heading', contentEditable: true },
      backgroundImage: createMediaUploadField({
        label: 'Background Image',
        mediaType: 'image',
        placeholder: 'https://...',
      }),
      autoplayIntervalMs: {
        type: 'number',
        label: 'Autoplay Interval (ms)',
        min: 0,
        max: 30000,
      },
      testimonials: templateTestimonialsField,
    },
    defaultProps: {
      eyebrow: 'TESTIMONIAL',
      heading: 'Words From Clients',
      backgroundImage: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      autoplayIntervalMs: 5500,
      testimonials: [
        {
          id: '1',
          quote:
            'Exemplary legal clarity, responsiveness, and courtroom preparation across our most critical mandates.',
          author: 'Prashant Chaudhari',
          role: 'Managing Director',
        },
      ],
    },
    render: (props) => <TemplateNodeView node={{ type: 'TestimonialCarousel', props }} />,
  },
  MapEmbed: {
    label: 'Template Map Embed',
    inline: true,
    fields: {
      title: { type: 'text', label: 'Map Title (Accessible Label)' },
      src: {
        type: 'text',
        label: 'Google Maps Embed / Share URL',
        placeholder: 'https://maps.google.com/maps?q=...&output=embed',
      },
      anchorId: { type: 'text', label: 'Anchor ID' },
      className: { type: 'text', label: 'CSS Classes' },
    },
    defaultProps: {
      anchorId: 'map',
      title: 'Office Location Map',
      src: 'https://maps.google.com/maps?q=Babarmahal,+Kathmandu,+Nepal&t=&z=16&ie=UTF8&iwloc=&output=embed',
      className: 'w-full relative h-[450px] sm:h-[500px] bg-[#f4f4f4] overflow-hidden scroll-mt-24',
    },
    render: (props) => <TemplateNodeView node={{ type: 'MapEmbed', props }} />,
  },
  NewsletterForm: {
    label: 'Template Newsletter Form',
    inline: true,
    fields: {
      placeholder: { type: 'text', label: 'Input Placeholder' },
      buttonLabel: { type: 'text', label: 'Button Label', contentEditable: true },
      successMessage: { type: 'text', label: 'Success Message' },
      ...createFormButtonActionFields(),
    },
    resolveFields: (data, { fields }) =>
      resolveFormButtonActionFields(fields, data.props.submitMode),
    defaultProps: {
      placeholder: 'Your Email Address',
      buttonLabel: 'SUBSCRIBE',
      successMessage: 'Thank you for subscribing!',
      submitMode: 'action',
      actionType: 'subscribe',
      redirectUrl: '',
    },
    render: (props) => <TemplateNodeView node={{ type: 'NewsletterForm', props }} />,
  },
  ArticleList: {
    label: 'Template Article List',
    inline: true,
    fields: {
      articles: templateArticlesField,
    },
    defaultProps: {
      articles: [
        {
          id: 'article-1',
          title: 'Recent Statutory Developments in Commercial Law',
          date: 'FEBRUARY 28, 2026',
          author: 'LEGAL DESK',
          image: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
          href: '#news',
        },
      ],
    },
    render: (props) => <TemplateNodeView node={{ type: 'ArticleList', props }} />,
  },
};

function toRootThemeStyle(themeVars: unknown): CSSProperties | undefined {
  if (!themeVars || typeof themeVars !== 'object' || Array.isArray(themeVars)) {
    return undefined;
  }
  const entries = Object.entries(themeVars).filter(
    (entry): entry is [string, string] => entry[0].startsWith('--') && typeof entry[1] === 'string'
  );
  if (entries.length === 0) {
    return undefined;
  }
  const style: Record<string, string> = Object.fromEntries(entries);
  return style;
}

export const puckConfig: PuckConfig = {
  categories: puckCategories,
  components: wrapPuckComponents({
    ...puckComponents,
    ...blockComponents,
    ...templateNodeComponents,
  }),
  root: {
    fields: {
      title: {
        type: 'text',
        label: 'Page Title',
      },
    },
    render: ({ children, themeVars }) => {
      const style = toRootThemeStyle(themeVars);
      if (!style) {
        return <>{children}</>;
      }
      return (
        <div
          style={style}
          className="has-[[data-template-node]]:bg-paper has-[[data-template-node]]:text-ink"
        >
          {children}
        </div>
      );
    },
  },
};

export const initialPageData: PuckPageData = DEFAULT_PAGE_DATA;
