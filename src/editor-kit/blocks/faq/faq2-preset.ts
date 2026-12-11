import type {
  AccordionGroupBlockProps,
  AccordionItem,
  ButtonProps,
  ColumnBlockProps,
  ColumnGroupBlockProps,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';

/** Full-width, no outer spacing: the section owns the band and the page column. */
const BASE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

/** A box that shares its row with its sibling. */
const GROWING_CELL_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  align: 'center',
  grow: true,
};

const BADGE_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 16, left: 0 },
};

const DESCRIPTION_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  // The bottom padding is the gap before the contact card, so the intro box can
  // keep a single `gap: 0` rhythm.
  paddingBox: { mode: 'all', top: 16, right: 0, bottom: 32, left: 0 },
};

const CARD_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 24, right: 24, bottom: 24, left: 24 },
};

const BADGE_PROPS: TextProps = {
  content: 'FAQ',
  // The chip variant keeps the bordered pill and hugs its label; the size is a
  // fixed 12px so the badge never grows with the toolbar presets.
  as: 'p',
  chip: true,
  align: 'left',
  size: 'sm',
  fontSizePx: 12,
  lineHeight: 1.3333,
  fontWeight: 500,
  color: '#262626',
  layout: BADGE_LAYOUT,
};

const HEADING_PROPS: TextProps = {
  content: 'Answers to common questions',
  // A Text block so the heading is edited inline, while the preset type scale
  // keeps the responsive size and the h2 tag.
  as: 'h2',
  align: 'left',
  size: 'base',
  sizePreset: 'section-title',
  color: '#000000',
  layout: BASE_LAYOUT,
};

const DESCRIPTION_PROPS: TextProps = {
  content:
    'Explore key details about our process, communication standards, and how we support clients from initial inquiry through delivery.',
  as: 'p',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  layout: DESCRIPTION_LAYOUT,
};

const CARD_TITLE_PROPS: TextProps = {
  content: 'Still have questions?',
  as: 'h3',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.5,
  fontWeight: 600,
  color: '#000000',
  layout: BASE_LAYOUT,
};

const CARD_DESCRIPTION_PROPS: TextProps = {
  content:
    'Cannot find the answer you are looking for? Reach out to our team for personalized guidance.',
  as: 'p',
  align: 'left',
  size: 'sm',
  fontSizePx: 14,
  lineHeight: 1.625,
  color: '#525252',
  layout: BASE_LAYOUT,
};

const CARD_BUTTON_PROPS: ButtonProps = {
  label: 'Contact Us',
  icon: '',
  iconPosition: 'end',
  variant: 'solid',
  color: 'primary',
  size: 'md',
  borderRadius: 'md',
  fullWidth: false,
  align: 'left',
  action: 'link',
  href: '/contact',
  target: '_self',
  anchorId: '',
  layout: BASE_LAYOUT,
};

const CONTACT_CARD_PROPS: ColumnBlockProps = {
  items: [
    { type: 'Text', props: CARD_TITLE_PROPS },
    { type: 'Text', props: CARD_DESCRIPTION_PROPS },
    { type: 'Button', props: CARD_BUTTON_PROPS },
  ] as ColumnBlockProps['items'],
  gap: 12,
  horizontalAlign: 'stretch',
  verticalAlign: 'start',
  backgroundColor: '#fafafa',
  borderWidth: 1,
  borderColor: '#e5e7eb',
  borderRadius: 0,
  boxShadow: 'none',
  layout: CARD_LAYOUT,
};

/** The list is an Accordion block, so its rows use the accordion item shape. */
const FAQ_ITEMS: AccordionItem[] = [
  {
    label: 'Who will I work with day to day?',
    description:
      'You are paired with a dedicated point of contact who coordinates every stage of the engagement and keeps communication straightforward.',
  },
  {
    label: 'How quickly can an engagement begin?',
    description:
      'Once scope and terms are confirmed, onboarding typically begins within a few business days using a shared kickoff checklist.',
  },
  {
    label: 'How do you handle confidentiality and sensitive records?',
    description:
      'All client documents are managed under strict access controls and confidentiality protocols from the moment they are shared.',
  },
  {
    label: 'What level of ongoing reporting is included?',
    description:
      'You receive concise status updates tied to agreed milestones along with direct access for questions between scheduled check-ins.',
  },
  {
    label: 'Can we start with a focused initial phase?',
    description:
      'Yes. Many clients begin with an initial assessment or single phase before expanding into a broader long-term engagement.',
  },
];

const FAQ_ACCORDION_PROPS: AccordionGroupBlockProps = {
  items: FAQ_ITEMS,
  allowMultipleOpen: false,
  expandIcon: 'chevron',
  defaultOpenIndex: -1,
  layout: { ...BASE_LAYOUT },
};

const introBoxProps: ColumnBlockProps = {
  items: [
    { type: 'Text', props: BADGE_PROPS },
    { type: 'Text', props: HEADING_PROPS },
    { type: 'Text', props: DESCRIPTION_PROPS },
    { type: 'ColumnBlock', props: CONTACT_CARD_PROPS },
  ] as ColumnBlockProps['items'],
  gap: 0,
  horizontalAlign: 'stretch',
  verticalAlign: 'start',
  backgroundColor: '',
  borderWidth: 0,
  borderColor: '',
  borderRadius: 0,
  boxShadow: 'none',
  layout: { ...GROWING_CELL_LAYOUT },
};

const faqBoxProps: ColumnBlockProps = {
  items: [{ type: 'AccordionGroupBlock', props: FAQ_ACCORDION_PROPS }] as ColumnBlockProps['items'],
  gap: 0,
  horizontalAlign: 'stretch',
  verticalAlign: 'start',
  backgroundColor: '',
  borderWidth: 0,
  borderColor: '',
  borderRadius: 0,
  boxShadow: 'none',
  layout: { ...GROWING_CELL_LAYOUT },
};

const SPLIT_PROPS: ColumnGroupBlockProps = {
  items: [
    { type: 'ColumnBlock', props: introBoxProps },
    { type: 'ColumnBlock', props: faqBoxProps },
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'start',
  gap: 64,
  layout: { ...BASE_LAYOUT },
};

/**
 * FAQ Split as a Section preset.
 *
 * The section owns the band (surface, bottom hairline, page column, 64px
 * vertical padding) and the inspector. Inside it a 50/50 row holds the intro
 * column (inline badge, heading and description plus a contact card) and an
 * Accordion block, which brings its own toolbar and inspector repeater.
 */
export const FAQ2_DEFAULT_PROPS: SectionBlockProps = {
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
    // from the page column, so the background still bleeds edge to edge.
    paddingBox: { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [{ type: 'ColumnGroupBlock', props: SPLIT_PROPS }] as SectionBlockProps['items'],
};
