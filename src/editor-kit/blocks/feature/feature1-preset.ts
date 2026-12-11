import type {
  FeatureIconName,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { createFeatureCardNode } from '@/editor-kit/blocks/feature/feature-card-preset';

/**
 * Base layout for the inline header blocks: full width, no outer spacing. The
 * vertical rhythm comes from each block's own padding box.
 */
const HEADER_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

const EYEBROW_LAYOUT: LayoutFieldProps = {
  ...HEADER_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 12, left: 0 },
};

const DESCRIPTION_LAYOUT: LayoutFieldProps = {
  ...HEADER_LAYOUT,
  paddingBox: { mode: 'all', top: 16, right: 0, bottom: 0, left: 0 },
};

type FeatureCardSeed = {
  icon: FeatureIconName;
  title: string;
  description: string;
};

/** Original Features Grid copy, kept so the preset lands with real content. */
const FEATURE_CARD_SEEDS: FeatureCardSeed[] = [
  {
    icon: 'shield',
    title: 'Dedicated Oversight',
    description:
      'Every engagement is guided by senior leadership accountable for standards and outcomes.',
  },
  {
    icon: 'layers',
    title: 'Structured Workflows',
    description:
      'Clear milestones and documented handoffs keep each stage organized and predictable.',
  },
  {
    icon: 'users',
    title: 'Direct Collaboration',
    description:
      'Work directly with the specialists managing your matter without unnecessary intermediaries.',
  },
  {
    icon: 'bar-chart',
    title: 'Measured Progress',
    description:
      'Concise status reporting tracks deliverables, timelines, and budget alignment accurately.',
  },
  {
    icon: 'lock',
    title: 'Confidential Handling',
    description:
      'Sensitive records and communications remain protected under strict access controls.',
  },
  {
    icon: 'check-circle',
    title: 'Consistent Delivery',
    description:
      'Tested review checkpoints maintain quality from initial intake through final completion.',
  },
];

const EYEBROW_PROPS: TextProps = {
  content: 'Capabilities',
  as: 'p',
  align: 'left',
  size: 'sm',
  fontSizePx: 12,
  // Matches `text-xs` line-height (1rem) so the label keeps the old rhythm.
  lineHeight: 1.3333,
  fontWeight: 500,
  color: '#525252',
  textTransform: 'uppercase',
  maxWidthPx: 768,
  layout: EYEBROW_LAYOUT,
};

const TITLE_PROPS: TextProps = {
  content: 'Built for clarity and dependable execution',
  // A Text block so the title is edited inline on the canvas, while the preset
  // type scale keeps the original responsive heading size and the h2 tag.
  as: 'h2',
  align: 'left',
  size: 'base',
  sizePreset: 'section-title',
  color: '#000000',
  maxWidthPx: 768,
  layout: HEADER_LAYOUT,
};

const DESCRIPTION_PROPS: TextProps = {
  content:
    'Structured practices and clear coordination keep complex work moving forward without unnecessary friction.',
  as: 'p',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  maxWidthPx: 672,
  layout: DESCRIPTION_LAYOUT,
};

/**
 * Features Grid as a Section preset.
 *
 * The section owns the band (surface, bottom hairline, page column, 64px
 * vertical padding) and the inspector. Inside it live three inline-editable
 * header blocks plus a card grid; every card is a block whose title and
 * description are inline Text blocks, so all copy is edited on the canvas.
 */
export const FEATURE1_DEFAULT_PROPS: SectionBlockProps = {
  anchorId: '',
  background: 'surface',
  backgroundColor: '',
  heightMode: 'auto',
  borderWidth: 1,
  borderStyle: 'solid',
  borderSides: 'bottom',
  borderColor: '#e5e7eb',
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
  overflow: 'visible',
  contentWidth: 'page',
  layout: {
    padding: '0px',
    // Vertical rhythm matches the old `padding: 64px`; horizontal spacing comes
    // from the page column wrapper, so the background still bleeds edge to edge.
    paddingBox: { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [
    {
      type: 'Text',
      props: EYEBROW_PROPS,
    },
    {
      type: 'Text',
      props: TITLE_PROPS,
    },
    {
      type: 'Text',
      props: DESCRIPTION_PROPS,
    },
    {
      type: 'FeatureCards',
      props: {
        items: FEATURE_CARD_SEEDS.map((seed) =>
          createFeatureCardNode(seed.icon, seed.title, seed.description)
        ),
      },
    },
  ] as SectionBlockProps['items'],
};
