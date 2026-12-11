import type {
  ButtonProps,
  ColumnBlockProps,
  ColumnGroupBlockProps,
  FeatureHighlightListProps,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { createCtaFeatureNode } from '@/editor-kit/blocks/cta/cta-feature-preset';
import { FIT_BOX_LAYOUT, boxWith } from '@/editor-kit/blocks/column/box-defaults';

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
  paddingBox: { mode: 'all', top: 16, right: 0, bottom: 32, left: 0 },
};

const BUTTONS_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  fitContent: true,
  align: 'left',
};

/**
 * Fit-to-content box that stays left-aligned; `FIT_BOX_LAYOUT` centres through
 * auto margins, which would push sibling buttons apart in the flex row.
 */
const LEFT_FIT_BOX_LAYOUT: LayoutFieldProps = { ...FIT_BOX_LAYOUT, align: 'left' };

const CARD_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 32, right: 32, bottom: 32, left: 32 },
};

const BADGE_PROPS: TextProps = {
  content: 'Get Started',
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
  content: 'Ready to move forward together?',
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
    'Connect with our team to discuss your goals, explore tailored options, and take the next step with confidence.',
  as: 'p',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  layout: DESCRIPTION_LAYOUT,
};

const PRIMARY_BUTTON_PROPS: ButtonProps = {
  label: 'Schedule a Call',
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
  layout: { ...BUTTONS_LAYOUT },
};

const SECONDARY_BUTTON_PROPS: ButtonProps = {
  ...PRIMARY_BUTTON_PROPS,
  label: 'Explore Services',
  variant: 'outline',
  color: 'primary',
  href: '/services',
};

const BUTTON_ROW_PROPS: ColumnGroupBlockProps = {
  items: [
    boxWith({ type: 'Button', props: PRIMARY_BUTTON_PROPS }, LEFT_FIT_BOX_LAYOUT),
    boxWith({ type: 'Button', props: SECONDARY_BUTTON_PROPS }, LEFT_FIT_BOX_LAYOUT),
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'center',
  gap: 12,
  layout: { ...BASE_LAYOUT },
};

/** Original CTA Split checklist copy, kept so the preset lands with content. */
const FEATURE_SEEDS: string[] = [
  'Clear communication at every stage',
  'Tailored guidance for your objectives',
  'Dedicated support from start to finish',
];

const CHECKLIST_LIST_PROPS: FeatureHighlightListProps = {
  // Inline rows: a small check icon beside one line of copy, flush inside the card.
  variant: 'inline',
  items: FEATURE_SEEDS.map(createCtaFeatureNode),
};

const COPY_BOX_PROPS: ColumnBlockProps = {
  items: [
    { type: 'Text', props: BADGE_PROPS },
    { type: 'Text', props: HEADING_PROPS },
    { type: 'Text', props: DESCRIPTION_PROPS },
    { type: 'ColumnGroupBlock', props: BUTTON_ROW_PROPS },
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

const CHECKLIST_BOX_PROPS: ColumnBlockProps = {
  items: [{ type: 'FeatureHighlightList', props: CHECKLIST_LIST_PROPS }],
  gap: 0,
  horizontalAlign: 'stretch',
  verticalAlign: 'start',
  backgroundColor: '#fafafa',
  borderWidth: 1,
  borderColor: '#e5e7eb',
  borderRadius: 0,
  boxShadow: 'none',
  layout: { ...CARD_LAYOUT },
};

const SPLIT_PROPS: ColumnGroupBlockProps = {
  items: [
    { type: 'ColumnBlock', props: COPY_BOX_PROPS },
    { type: 'ColumnBlock', props: CHECKLIST_BOX_PROPS },
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'start',
  gap: 64,
  layout: { ...BASE_LAYOUT },
};

/**
 * CTA Split as a Section preset.
 *
 * The section owns the band (surface, bottom hairline, page column, 64px
 * vertical padding) and the inspector. Inside it a 50/50 row holds inline badge,
 * heading, description and buttons beside a checklist card whose rows are
 * `FeatureHighlight` blocks with inline Text copy.
 */
export const CTA2_DEFAULT_PROPS: SectionBlockProps = {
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
