import {
  Suspense,
  type ComponentType,
  type CSSProperties,
  type ReactElement,
  type ReactNode,
} from 'react';
import type { Config, Fields, PuckContext } from '@puckeditor/core';
import { BlockErrorBoundary } from '@/features/editor/components/BlockErrorBoundary';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { BlockWidthWrapper } from '@/features/editor/components/BlockWidthWrapper';
import { HeaderBlock } from '@/features/editor/components/blocks/HeaderBlock';
import { Contact1 } from '@/features/editor/components/contact';
import { CTA1, CTA2 } from '@/features/editor/components/cta';
import { FAQ1, FAQ2 } from '@/features/editor/components/faq';
import { Feature1, Feature2 } from '@/features/editor/components/feature';
import { Footer2, FooterSimple } from '@/features/editor/components/footer';
import { LazyBlock } from '@/features/editor/components/LazyBlock';
import { Stats1, Stats2 } from '@/features/editor/components/stats';
import {
  DEFAULT_LAYOUT,
  getGridColumnsClass,
  getTextAlignClass,
  layoutField,
} from '@/features/editor/config/field-options';
import {
  ClientPartnerRenderer,
  GalleryRenderer,
  HeroSliderRenderer,
  LazyTemplateNodeView,
  MapRenderer,
  SectionFallback,
  TeamsRenderer,
  VideoRenderer,
} from '@/features/editor/config/public-lazy-renderers';
import type { CmsEditorComponentProps, LayoutFieldProps } from '@/features/editor/types';
import { DEFAULT_CONTACT1_DATA } from '@/features/editor/utils/contact-utils';
import { DEFAULT_CTA1_DATA, DEFAULT_CTA2_DATA } from '@/features/editor/utils/cta-utils';
import { DEFAULT_FAQ1_DATA, DEFAULT_FAQ2_DATA } from '@/features/editor/utils/faq-utils';
import {
  DEFAULT_FEATURE1_DATA,
  DEFAULT_FEATURE2_DATA,
} from '@/features/editor/utils/feature-utils';
import {
  DEFAULT_FOOTER_2_DATA,
  DEFAULT_FOOTER_SIMPLE_DATA,
} from '@/features/editor/utils/footer-utils';
import { isTemplateHeroSliderProps } from '@/features/editor/utils/layout-utils';
import { DEFAULT_STATS1_DATA, DEFAULT_STATS2_DATA } from '@/features/editor/utils/stats-utils';

type PublicComponentConfig<Props extends Record<string, unknown>> = {
  label?: string;
  inline?: boolean;
  fields?: Partial<Fields<Props>>;
  defaultProps?: Props;
  render: NonNullable<Config<{ Block: Props }>['components']['Block']>['render'];
};

type PublicComponentMap = {
  [K in keyof CmsEditorComponentProps]?: PublicComponentConfig<CmsEditorComponentProps[K]>;
};

type RenderWithPuckContext = Record<string, unknown> & {
  layout?: Partial<LayoutFieldProps>;
  puck?: Partial<PuckContext>;
};

function isCardPreviewRender(props: { puck?: Partial<PuckContext> }): boolean {
  const metadata = props.puck?.metadata;
  return Boolean(metadata && metadata.isCardPreview === true);
}

function isLayoutFieldValue(value: unknown): value is Partial<LayoutFieldProps> {
  return typeof value === 'object' && value !== null;
}

const LEAF_TEMPLATE_ATOM_TYPES = new Set<keyof CmsEditorComponentProps>([
  'Container',
  'TextNode',
  'LinkNode',
  'ImageNode',
]);

function renderTemplateBlock(
  type: keyof CmsEditorComponentProps,
  props: Record<string, unknown> & { puck?: Partial<PuckContext> },
  options?: { viewportGated?: boolean; minHeight?: string }
): ReactElement {
  const nodeElement = <LazyTemplateNodeView node={{ type, props }} />;

  if (options?.viewportGated) {
    return (
      <LazyBlock
        immediate={isCardPreviewRender(props)}
        minHeightClassName={options.minHeight ?? 'min-h-[320px]'}
      >
        <Suspense
          fallback={<SectionFallback label="Loading section..." minHeight={options.minHeight} />}
        >
          {nodeElement}
        </Suspense>
      </LazyBlock>
    );
  }

  return nodeElement;
}

function wrapPublicComponents(components: PublicComponentMap): Config['components'] {
  const wrapped: Config['components'] = {};

  for (const key of Object.keys(components) as (keyof CmsEditorComponentProps)[]) {
    const config = components[key];
    if (!config) {
      continue;
    }
    if (LEAF_TEMPLATE_ATOM_TYPES.has(key)) {
      wrapped[key] = config;
      continue;
    }

    const OriginalRender = config.render as unknown as ComponentType<RenderWithPuckContext>;
    const hasLayout = Boolean(config.fields && 'layout' in config.fields);

    wrapped[key] = {
      ...config,
      inline: hasLayout ? true : config.inline,
      render: (props: RenderWithPuckContext) => {
        const content =
          hasLayout && !(key === 'HeroSlider' && isTemplateHeroSliderProps(props)) ? (
            <BlockWidthWrapper
              layout={isLayoutFieldValue(props.layout) ? props.layout : undefined}
              dragRef={props.puck?.dragRef}
            >
              <OriginalRender {...props} />
            </BlockWidthWrapper>
          ) : (
            <OriginalRender {...props} />
          );

        return <BlockErrorBoundary blockType={key}>{content}</BlockErrorBoundary>;
      },
    };
  }

  return wrapped;
}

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
  return Object.fromEntries(entries);
}

const publicCmsComponents: PublicComponentMap = {
  Header: {
    fields: { layout: layoutField },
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
    fields: { layout: layoutField },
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
        renderTemplateBlock('HeroSlider', props, { minHeight: 'min-h-[520px]' })
      ) : (
        <Suspense fallback={<SectionFallback label="Loading hero..." minHeight="min-h-[420px]" />}>
          <HeroSliderRenderer {...props} />
        </Suspense>
      ),
  },

  TeamSection: {
    fields: { layout: layoutField },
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
    render: (props) => (
      <Suspense fallback={<SectionFallback label="Loading team..." minHeight="min-h-[320px]" />}>
        <TeamsRenderer {...props} />
      </Suspense>
    ),
  },

  ClientPartnerSection: {
    fields: { layout: layoutField },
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
    render: (props) => (
      <Suspense
        fallback={<SectionFallback label="Loading partners..." minHeight="min-h-[180px]" />}
      >
        <ClientPartnerRenderer {...props} />
      </Suspense>
    ),
  },

  VideoUpload: {
    fields: { layout: layoutField },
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
    render: (props) => {
      const cardPreview = isCardPreviewRender(props);
      return (
        <LazyBlock immediate={cardPreview} minHeightClassName="min-h-[340px]">
          <Suspense
            fallback={<SectionFallback label="Loading video..." minHeight="min-h-[340px]" />}
          >
            <VideoRenderer {...props} disableAutoPlay={cardPreview} />
          </Suspense>
        </LazyBlock>
      );
    },
  },

  ImageUpload: {
    fields: { layout: layoutField },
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
    render: (props) => (
      <Suspense fallback={<SectionFallback label="Loading gallery..." minHeight="min-h-[320px]" />}>
        <GalleryRenderer {...props} disableLightbox={isCardPreviewRender(props)} />
      </Suspense>
    ),
  },

  Hero: {
    fields: { layout: layoutField },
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
    fields: { layout: layoutField },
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
    fields: {
      items: { type: 'slot' },
      layout: layoutField,
    },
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
    fields: {
      items: { type: 'slot' },
      layout: layoutField,
    },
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
    fields: { layout: layoutField },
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
    fields: { layout: layoutField },
    defaultProps: {
      content: 'Enter legal article content, practice area overview, or case summary details here.',
      size: 'base',
      align: 'left',
      layout: DEFAULT_LAYOUT,
    },
    render: ({ content, size, align, layout }) => {
      const sizeClass = size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-base';
      return (
        <BlockLayout layout={layout}>
          <p className={`leading-7 text-slate-700 ${sizeClass} ${getTextAlignClass(align)}`}>
            {content}
          </p>
        </BlockLayout>
      );
    },
  },

  RichText: {
    fields: {
      richtext: { type: 'richtext', label: 'Rich text' },
      layout: layoutField,
    },
    defaultProps: {
      richtext: '<h2>Rich Text Heading</h2><p>Add formatted body content here.</p>',
      layout: DEFAULT_LAYOUT,
    },
    render: ({ richtext, layout }) => (
      <BlockLayout layout={layout}>
        <div className="prose max-w-none text-slate-700">{richtext}</div>
      </BlockLayout>
    ),
  },

  Button: {
    fields: { layout: layoutField },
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
            className={`inline-flex items-center px-4 py-2 text-xs font-semibold transition ${variantClass}`}
          >
            {label}
          </a>
        </BlockLayout>
      );
    },
  },

  Map: {
    fields: { layout: layoutField },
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
    render: (props) => {
      const cardPreview = isCardPreviewRender(props);
      return (
        <LazyBlock immediate={cardPreview} minHeightClassName="min-h-[340px]">
          <Suspense fallback={<SectionFallback label="Loading map..." minHeight="min-h-[340px]" />}>
            <MapRenderer {...props} disableLiveEmbed={cardPreview} />
          </Suspense>
        </LazyBlock>
      );
    },
  },

  FooterSimple: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_FOOTER_SIMPLE_DATA,
    render: (props) => <FooterSimple {...props} />,
  },

  Footer2: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_FOOTER_2_DATA,
    render: (props) => <Footer2 {...props} />,
  },

  CTA1: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_CTA1_DATA,
    render: (props) => <CTA1 {...props} />,
  },

  CTA2: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_CTA2_DATA,
    render: (props) => <CTA2 {...props} />,
  },

  FAQ1: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_FAQ1_DATA,
    render: (props) => <FAQ1 {...props} />,
  },

  FAQ2: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_FAQ2_DATA,
    render: (props) => <FAQ2 {...props} />,
  },

  Stats1: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_STATS1_DATA,
    render: (props) => <Stats1 {...props} />,
  },

  Stats2: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_STATS2_DATA,
    render: (props) => <Stats2 {...props} />,
  },

  Feature1: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_FEATURE1_DATA,
    render: (props) => <Feature1 {...props} />,
  },

  Feature2: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_FEATURE2_DATA,
    render: (props) => <Feature2 {...props} />,
  },

  Contact1: {
    fields: { layout: layoutField },
    defaultProps: DEFAULT_CONTACT1_DATA,
    render: (props) => <Contact1 {...props} />,
  },
};

const publicTemplateComponents: PublicComponentMap = {
  NavHeader: {
    inline: true,
    defaultProps: {},
    render: (props) => renderTemplateBlock('NavHeader', props, { minHeight: 'min-h-[72px]' }),
  },
  Container: {
    inline: true,
    fields: { content: { type: 'slot' } },
    defaultProps: { as: 'div', content: [] },
    render: (props) => renderTemplateBlock('Container', props, { minHeight: 'min-h-[80px]' }),
  },
  TextNode: {
    inline: true,
    fields: { content: { type: 'slot' } },
    defaultProps: {},
    render: (props) => renderTemplateBlock('TextNode', props, { minHeight: 'min-h-[24px]' }),
  },
  LinkNode: {
    inline: true,
    fields: { content: { type: 'slot' } },
    defaultProps: {},
    render: (props) => renderTemplateBlock('LinkNode', props, { minHeight: 'min-h-[24px]' }),
  },
  ImageNode: {
    inline: true,
    defaultProps: {},
    render: (props) => renderTemplateBlock('ImageNode', props, { minHeight: 'min-h-[120px]' }),
  },
  OrbitalShowcase: {
    inline: true,
    defaultProps: {},
    render: (props) => renderTemplateBlock('OrbitalShowcase', props),
  },
  AccordionList: {
    inline: true,
    defaultProps: {},
    render: (props) => renderTemplateBlock('AccordionList', props),
  },
  TabbedAccordion: {
    inline: true,
    defaultProps: {},
    render: (props) => renderTemplateBlock('TabbedAccordion', props),
  },
  VideoFeatureCard: {
    inline: true,
    defaultProps: {
      posterSrc: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      posterAlt: 'Law Firm Video Overview',
      videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1',
      videoTitle: 'Law Firm Overview',
      wrapperClassName:
        'relative w-full aspect-[6/5] sm:min-h-[460px] lg:min-h-[500px] rounded-[4px] overflow-hidden shadow-xl group',
    },
    render: (props) =>
      renderTemplateBlock('VideoFeatureCard', props, {
        viewportGated: true,
        minHeight: 'min-h-[380px]',
      }),
  },
  ReviewVideoBanner: {
    inline: true,
    defaultProps: {
      heading: 'Reviews From Our Clients',
      description:
        'We provide strategic corporate governance and litigation counsel tailored to complex legal matters.',
      backgroundImage: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      floatingBoxImage: 'https://images.pexels.com/photos/401107/pexels-photo-401107.jpeg',
      videoUrl: 'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?autoplay=1',
    },
    render: (props) =>
      renderTemplateBlock('ReviewVideoBanner', props, {
        viewportGated: true,
        minHeight: 'min-h-[360px]',
      }),
  },
  ConsultationForm: {
    inline: true,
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
    render: (props) => renderTemplateBlock('ConsultationForm', props),
  },
  TeamGrid: {
    inline: true,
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
    render: (props) => renderTemplateBlock('TeamGrid', props),
  },
  SkillBars: {
    inline: true,
    defaultProps: {
      heading: 'Firm Capabilities',
      description: 'Decades of specialized corporate advisory and appellate litigation practice.',
      skills: [
        { name: 'Practice Area', percent: 85 },
        { name: 'Client Satisfaction', percent: 98 },
        { name: 'Successful Mandates', percent: 92 },
      ],
    },
    render: (props) => renderTemplateBlock('SkillBars', props),
  },
  CaseStudiesCarousel: {
    inline: true,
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
    render: (props) => renderTemplateBlock('CaseStudiesCarousel', props),
  },
  TestimonialCarousel: {
    inline: true,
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
    render: (props) => renderTemplateBlock('TestimonialCarousel', props),
  },
  MapEmbed: {
    inline: true,
    defaultProps: {
      anchorId: 'map',
      title: 'Office Location Map',
      src: 'https://maps.google.com/maps?q=Babarmahal,+Kathmandu,+Nepal&t=&z=16&ie=UTF8&iwloc=&output=embed',
      className: 'w-full relative h-[450px] sm:h-[500px] bg-[#f4f4f4] overflow-hidden scroll-mt-24',
    },
    render: (props) =>
      renderTemplateBlock('MapEmbed', props, {
        viewportGated: true,
        minHeight: 'min-h-[420px]',
      }),
  },
  NewsletterForm: {
    inline: true,
    defaultProps: {
      placeholder: 'Your Email Address',
      buttonLabel: 'SUBSCRIBE',
      successMessage: 'Thank you for subscribing!',
      submitMode: 'action',
      actionType: 'subscribe',
      redirectUrl: '',
    },
    render: (props) => renderTemplateBlock('NewsletterForm', props),
  },
  ArticleList: {
    inline: true,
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
    render: (props) => renderTemplateBlock('ArticleList', props),
  },
};

export const publicPuckConfig: Config = {
  components: wrapPublicComponents({ ...publicCmsComponents, ...publicTemplateComponents }),
  root: {
    render: ({ children, themeVars }: { children?: ReactNode; themeVars?: unknown }) => {
      const style = toRootThemeStyle(themeVars);
      const body = (
        <Suspense fallback={<SectionFallback label="Loading page..." minHeight="min-h-[320px]" />}>
          {children}
        </Suspense>
      );
      if (!style) {
        return body;
      }
      return (
        <div
          style={style}
          className="has-[[data-template-node]]:bg-paper has-[[data-template-node]]:text-ink"
        >
          {body}
        </div>
      );
    },
  },
};
