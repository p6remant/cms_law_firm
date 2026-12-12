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
    value: '99.4%',
    label: 'Client Retention',
    description: 'Long-term partnerships sustained across multi-year engagements.',
  },
  {
    value: '$2.4B',
    label: 'Managed Volume',
    description: 'Complex transactions and strategic initiatives guided end to end.',
  },
  {
    value: '48 hrs',
    label: 'Initial Turnaround',
    description: 'Structured scope review and milestone plan delivered promptly.',
  },
  {
    value: '30+',
    label: 'Years of Practice',
    description: 'Senior leadership directly involved at every stage of delivery.',
  },
];

function createStatCell(seed: StatSeed): { type: 'ColumnBlock'; props: ColumnBlockProps } {
  const valueProps: TextProps = {
    content: seed.value,
    as: 'p',
    align: 'left',
    size: 'lg',
    fontSizePx: 40,
    fontWeight: 600,
    lineHeight: 1.1,
    color: '#000000',
    layout: BASE_LAYOUT,
  };

  const labelProps: TextProps = {
    content: seed.label,
    as: 'p',
    align: 'left',
    size: 'sm',
    fontSizePx: 14,
    fontWeight: 500,
    color: '#000000',
    layout: {
      ...BASE_LAYOUT,
      paddingBox: { mode: 'all', top: 10, right: 0, bottom: 0, left: 0 },
    },
  };

  const descriptionProps: TextProps = {
    content: seed.description,
    as: 'p',
    align: 'left',
    size: 'sm',
    fontSizePx: 14,
    lineHeight: 1.6,
    color: '#525252',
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
        paddingBox: { mode: 'all', top: 24, right: 24, bottom: 24, left: 24 },
      }),
      horizontalAlign: 'start',
      verticalAlign: 'start',
      borderWidth: 1,
      borderColor: '#e5e7eb',
      items: [
        { type: 'Text', props: valueProps },
        { type: 'Text', props: labelProps },
        { type: 'Text', props: descriptionProps },
      ] as ColumnBlockProps['items'],
    },
  };
}

const STATS_ROW: ColumnGroupBlockProps = {
  items: STAT_SEEDS.map(createStatCell),
  direction: 'row',
  justify: 'start',
  alignItems: 'stretch',
  gap: 0,
  layout: BASE_LAYOUT,
};

/**
 * Stats 1 rebuilt as a Section preset composed strictly from core blocks
 * (SectionBlock -> ColumnGroupBlock -> ColumnBlock -> inline-editable Text).
 */
export const STATS1_PRESET: SectionBlockProps = {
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
    paddingBox: { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [{ type: 'ColumnGroupBlock', props: STATS_ROW }] as SectionBlockProps['items'],
};
