import type { LayoutFieldProps, SectionBlockProps, TextProps } from '@/features/editor/types';
import { createFaqItemNode, type FaqSeed } from '@/editor-kit/blocks/faq/faq-item-preset';

/** Full-width header block; the section owns the band and the reading column. */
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

const EYEBROW_PROPS: TextProps = {
  content: 'FAQ',
  as: 'p',
  align: 'center',
  size: 'sm',
  fontSizePx: 12,
  // Matches `text-xs` line-height (1rem) so the label keeps the old rhythm.
  lineHeight: 1.3333,
  fontWeight: 500,
  color: '#525252',
  textTransform: 'uppercase',
  layout: EYEBROW_LAYOUT,
};

const HEADING_PROPS: TextProps = {
  content: 'Frequently asked questions',
  // A Text block so the heading is edited inline, while the preset type scale
  // keeps the responsive size and the h2 tag.
  as: 'h2',
  align: 'center',
  size: 'base',
  sizePreset: 'section-title',
  color: '#000000',
  layout: HEADER_LAYOUT,
};

const DESCRIPTION_PROPS: TextProps = {
  content:
    'Find clear answers to common questions about getting started, project timelines, and how we work together.',
  as: 'p',
  align: 'center',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  maxWidthPx: 672,
  layout: DESCRIPTION_LAYOUT,
};

/** Original FAQ Centered copy, kept so the preset lands with real content. */
const FAQ_SEEDS: FaqSeed[] = [
  {
    question: 'How do we get started?',
    answer:
      'Reach out through our contact form or schedule an introductory call. We review your goals and outline the next steps within one business day.',
  },
  {
    question: 'What happens during an initial consultation?',
    answer:
      'We discuss your objectives, review any relevant background materials, and clarify priorities so you leave with a practical path forward.',
  },
  {
    question: 'What are your typical timelines?',
    answer:
      'Every engagement follows an agreed milestone schedule shared upfront, with clear check-ins at each stage so you always know what comes next.',
  },
  {
    question: 'How is pricing structured?',
    answer:
      'We provide transparent proposals before any work begins, offering fixed-fee packages for defined scopes or structured retainers for ongoing support.',
  },
  {
    question: 'Can we adjust the scope if our needs change?',
    answer:
      'Yes. Whenever priorities shift, we review any timeline or fee updates with you in advance before making changes to the plan.',
  },
];

/**
 * FAQ Centered as a Section preset.
 *
 * The section owns the band (surface, bottom hairline, 48rem reading column,
 * 64px vertical padding) and the inspector. Inside it live three inline Text
 * header blocks plus the question list; every row's question and answer are
 * inline Text blocks, so all copy is edited on the canvas.
 */
export const FAQ1_DEFAULT_PROPS: SectionBlockProps = {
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
  contentWidth: 'narrow',
  layout: {
    padding: '0px',
    // Vertical rhythm matches the old `padding: 64px`; horizontal spacing comes
    // from the narrow column wrapper, so the background still bleeds edge to edge.
    paddingBox: { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [
    { type: 'Text', props: EYEBROW_PROPS },
    { type: 'Text', props: HEADING_PROPS },
    { type: 'Text', props: DESCRIPTION_PROPS },
    {
      type: 'FaqList',
      props: {
        separated: true,
        items: FAQ_SEEDS.map(createFaqItemNode),
      },
    },
  ] as SectionBlockProps['items'],
};
