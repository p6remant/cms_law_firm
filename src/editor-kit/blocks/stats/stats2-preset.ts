import type {
  ColumnBlockProps,
  ColumnGroupBlockProps,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { GROWING_BOX_LAYOUT, boxDefaults } from '@/editor-kit/blocks/column/box-defaults';

const BASE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

type StatSeed = {
  value: string;
  label: string;
  description: string;
};

const STAT_SEEDS: StatSeed[] = [
  {
    value: '1,200+',
    label: 'Completed Engagements',
    description: 'Delivered on schedule across regional and international markets.',
  },
  {
    value: '96%',
    label: 'Milestone Accuracy',
    description: 'Projects completed within agreed timelines and transparent budgets.',
  },
  {
    value: '24/7',
    label: 'Dedicated Access',
    description: 'Direct coordination with your assigned leadership team.',
  },
  {
    value: '18',
    label: 'Global Offices',
    description: 'Coordinated cross-border support wherever operations scale.',
  },
];

function createStatCard(seed: StatSeed): { type: 'ColumnBlock'; props: ColumnBlockProps } {
  const valueProps: TextProps = {
    content: seed.value,
    as: 'p',
    align: 'left',
    size: 'lg',
    fontSizePx: 40,
    fontWeight: 700,
    lineHeight: 1.1,
    color: '#ffffff',
    layout: BASE_LAYOUT,
  };

  const labelProps: TextProps = {
    content: seed.label,
    as: 'p',
    align: 'left',
    size: 'sm',
    fontSizePx: 14,
    fontWeight: 500,
    color: '#ffffff',
    layout: {
      ...BASE_LAYOUT,
      paddingBox: { mode: 'all', top: 12, right: 0, bottom: 0, left: 0 },
    },
  };

  const descriptionProps: TextProps = {
    content: seed.description,
    as: 'p',
    align: 'left',
    size: 'sm',
    fontSizePx: 14,
    lineHeight: 1.6,
    color: '#a3a3a3',
    layout: {
      ...BASE_LAYOUT,
      paddingBox: { mode: 'all', top: 8, right: 0, bottom: 0, left: 0 },
    },
  };

  return {
    type: 'ColumnBlock',
    props: {
      ...boxDefaults({
        ...GROWING_BOX_LAYOUT,
        paddingBox: { mode: 'all', top: 28, right: 28, bottom: 28, left: 28 },
      }),
      horizontalAlign: 'start',
      verticalAlign: 'start',
      backgroundColor: '#0a0a0a',
      borderWidth: 1,
      borderColor: '#262626',
      items: [
        { type: 'Text', props: valueProps },
        { type: 'Text', props: labelProps },
        { type: 'Text', props: descriptionProps },
      ] as ColumnBlockProps['items'],
    },
  };
}

const STATS_CARDS_ROW: ColumnGroupBlockProps = {
  items: STAT_SEEDS.map(createStatCard),
  direction: 'row',
  justify: 'start',
  alignItems: 'stretch',
  gap: 24,
  layout: BASE_LAYOUT,
};

/**
 * Stats 2 rebuilt as a Section preset composed strictly from core blocks
 * (SectionBlock -> ColumnGroupBlock -> boxed ColumnBlock -> inline-editable Text).
 */
export const STATS2_PRESET: SectionBlockProps = {
  anchorId: '',
  background: 'ink',
  backgroundColor: '#000000',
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
  overflow: 'visible',
  contentWidth: 'page',
  layout: {
    padding: '0px',
    paddingBox: { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [{ type: 'ColumnGroupBlock', props: STATS_CARDS_ROW }] as SectionBlockProps['items'],
};
