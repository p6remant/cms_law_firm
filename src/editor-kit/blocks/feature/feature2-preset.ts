import type {
  ButtonProps,
  ColumnBlockProps,
  ColumnGroupBlockProps,
  FeatureHighlightProps,
  FeatureIconName,
  ImageBoxBlockProps,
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
  paddingBox: { mode: 'all', top: 16, right: 0, bottom: 0, left: 0 },
};

const BUTTON_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 32, right: 0, bottom: 0, left: 0 },
  fitContent: true,
};

const ROW_TITLE_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 4, left: 0 },
};

const ROW_BODY_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
};

const BADGE_PROPS: TextProps = {
  content: 'Platform Overview',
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
  content: 'Structured oversight across every stage',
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
    'Coordinate teams, documentation, and critical deadlines in one disciplined environment built for accountability.',
  as: 'p',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  maxWidthPx: 672,
  layout: DESCRIPTION_LAYOUT,
};

const ROW_TITLE_PROPS: TextProps = {
  content: 'New capability',
  as: 'h3',
  align: 'left',
  size: 'base',
  sizePreset: 'feature-row-title',
  color: '#000000',
  layout: ROW_TITLE_LAYOUT,
};

const ROW_BODY_PROPS: TextProps = {
  content: 'Describe how this capability supports clear execution.',
  as: 'p',
  align: 'left',
  size: 'base',
  sizePreset: 'feature-row-body',
  color: '#525252',
  layout: ROW_BODY_LAYOUT,
};

type FeatureRowSeed = {
  icon: FeatureIconName;
  title: string;
  description: string;
};

/** Original Features Split copy, kept so the preset lands with real content. */
const FEATURE_ROW_SEEDS: FeatureRowSeed[] = [
  {
    icon: 'sparkles',
    title: 'Focused Intake',
    description: 'Capture objectives, key documents, and stakeholder priorities from day one.',
  },
  {
    icon: 'zap',
    title: 'Timely Turnaround',
    description: 'Respond promptly to shifting requirements with clear ownership at every step.',
  },
  {
    icon: 'globe',
    title: 'Cross-Region Alignment',
    description: 'Keep distributed teams working from a single, reliable source of record.',
  },
];

/** Builds the two inline Text blocks that make up a row's copy. */
function rowTextItems(title: string, description: string): FeatureHighlightProps['items'] {
  return [
    { type: 'Text', props: { ...ROW_TITLE_PROPS, content: title } },
    { type: 'Text', props: { ...ROW_BODY_PROPS, content: description } },
  ] as FeatureHighlightProps['items'];
}

/** Builds a row node for the Features Split preset. */
function createFeatureRowNode(seed: FeatureRowSeed): {
  type: 'FeatureHighlight';
  props: FeatureHighlightProps;
} {
  return {
    type: 'FeatureHighlight',
    props: { icon: seed.icon, items: rowTextItems(seed.title, seed.description) },
  };
}

/**
 * Props for a freshly inserted row. `insert` copies these defaults and
 * `populateIds` assigns ids to both nested Text blocks, so a new row is
 * immediately editable inline.
 */
export const FEATURE_HIGHLIGHT_DEFAULT_PROPS: FeatureHighlightProps = {
  icon: 'check-circle',
  items: rowTextItems(ROW_TITLE_PROPS.content, ROW_BODY_PROPS.content),
};

const CTA_PROPS: ButtonProps = {
  label: 'Learn More',
  icon: '',
  iconPosition: 'end',
  variant: 'solid',
  color: 'primary',
  size: 'md',
  borderRadius: 'md',
  fullWidth: false,
  align: 'left',
  action: 'link',
  href: '/services',
  target: '_self',
  anchorId: '',
  layout: BUTTON_LAYOUT,
};

const MEDIA_PROPS: ImageBoxBlockProps = {
  imageUrl:
    'https://images.unsplash.com/photo-1497366216548-37526070297c?auto=format&fit=crop&w=1000&q=80',
  alt: 'Team reviewing project milestones in a boardroom',
  aspectRatio: '4/3',
  layout: BASE_LAYOUT,
};

const copyBoxProps: ColumnBlockProps = {
  items: [
    { type: 'Text', props: BADGE_PROPS },
    { type: 'Text', props: HEADING_PROPS },
    { type: 'Text', props: DESCRIPTION_PROPS },
    {
      type: 'FeatureHighlightList',
      props: { items: FEATURE_ROW_SEEDS.map(createFeatureRowNode) },
    },
    { type: 'Button', props: CTA_PROPS },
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

const mediaBoxProps: ColumnBlockProps = {
  items: [{ type: 'ImageBoxBlock', props: MEDIA_PROPS }] as ColumnBlockProps['items'],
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
    { type: 'ColumnBlock', props: copyBoxProps },
    { type: 'ColumnBlock', props: mediaBoxProps },
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'center',
  gap: 64,
  layout: { ...BASE_LAYOUT },
};

export const FEATURE2_DEFAULT_PROPS: SectionBlockProps = {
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
    // Vertical rhythm matches the old 64px band padding; horizontal spacing
    // comes from the page column, so the background still bleeds edge to edge.
    paddingBox: { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [{ type: 'ColumnGroupBlock', props: SPLIT_PROPS }] as SectionBlockProps['items'],
};
