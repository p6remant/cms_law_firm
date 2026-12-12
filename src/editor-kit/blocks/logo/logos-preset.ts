import type {
  ColumnGroupBlockProps,
  LayoutFieldProps,
  LogoBlockProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { FIT_BOX_LAYOUT, boxWith } from '@/editor-kit/blocks/column/box-defaults';

const BASE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'center',
};

const HEADING_PROPS: TextProps = {
  content: 'Trusted by leading global organizations',
  as: 'p',
  align: 'center',
  size: 'sm',
  sizePreset: 'eyebrow',
  textTransform: 'uppercase',
  letterSpacingPx: 1,
  color: '#64748b',
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'all', top: 0, right: 0, bottom: 20, left: 0 },
  },
};

const PARTNER_NAMES = ['LexCorp', 'Apex Legal', 'Vanguard LLP', 'veriTech'];

function createPartnerLogoCell(name: string) {
  const logoProps: LogoBlockProps = {
    text: name,
    textColor: '#94a3b8',
    imageUrl: '',
    alt: name,
    href: '',
    target: '_self',
    heightPx: 28,
    layout: {
      ...BASE_LAYOUT,
      fitContent: true,
    },
  };

  return boxWith({ type: 'LogoBlock', props: logoProps }, FIT_BOX_LAYOUT, {
    horizontalAlign: 'center',
    verticalAlign: 'center',
  });
}

const LOGOS_ROW: ColumnGroupBlockProps = {
  items: PARTNER_NAMES.map(createPartnerLogoCell),
  direction: 'row',
  justify: 'center',
  alignItems: 'center',
  gap: 32,
  layout: BASE_LAYOUT,
};

/**
 * Logo Strip rebuilt as a Section preset composed strictly from core blocks
 * (SectionBlock -> inline-editable Text + ColumnGroupBlock -> LogoBlock items).
 */
export const LOGOS_PRESET: SectionBlockProps = {
  anchorId: '',
  background: 'surface',
  backgroundColor: '#ffffff',
  heightMode: 'auto',
  borderWidth: 1,
  borderStyle: 'solid',
  borderSides: 'bottom',
  borderColor: '#e2e8f0',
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
  contentAlign: 'center',
  layout: {
    padding: '0px',
    paddingBox: { mode: 'axis', top: 36, right: 0, bottom: 36, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [
    { type: 'Text', props: HEADING_PROPS },
    { type: 'ColumnGroupBlock', props: LOGOS_ROW },
  ] as SectionBlockProps['items'],
};
