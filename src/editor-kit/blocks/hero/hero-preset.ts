import type {
  ButtonProps,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';

const BASE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'center',
};

const EYEBROW_PROPS: TextProps = {
  content: 'CMS LAW PLATFORM',
  as: 'p',
  align: 'center',
  size: 'sm',
  sizePreset: 'eyebrow',
  textTransform: 'uppercase',
  letterSpacingPx: 1.5,
  color: '#94a3b8',
  maxWidthPx: 768,
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'all', top: 0, right: 0, bottom: 16, left: 0 },
  },
};

const HEADING_PROPS: TextProps = {
  content: 'Trusted counsel for complex legal matters',
  as: 'h1',
  align: 'center',
  size: 'lg',
  fontSizePx: 48,
  fontWeight: 700,
  lineHeight: 1.15,
  color: '#ffffff',
  maxWidthPx: 768,
  layout: BASE_LAYOUT,
};

const SUBHEADING_PROPS: TextProps = {
  content:
    'Build a clear, professional firm website with modular sections for practice areas, counsel, and client intake.',
  as: 'p',
  align: 'center',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#cbd5e1',
  maxWidthPx: 672,
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'all', top: 16, right: 0, bottom: 28, left: 0 },
  },
};

const CTA_BUTTON_PROPS: ButtonProps = {
  label: 'Get started',
  icon: '',
  iconPosition: 'end',
  variant: 'solid',
  color: 'secondary',
  size: 'md',
  borderRadius: 'none',
  align: 'center',
  action: 'link',
  href: '/contact',
  target: '_self',
  anchorId: '',
  layout: {
    ...BASE_LAYOUT,
    fitContent: true,
  },
};

/**
 * Hero rebuilt as a Section preset composed strictly from core blocks
 * (SectionBlock -> inline-editable Text blocks + Button).
 */
export const HERO_PRESET: SectionBlockProps = {
  anchorId: '',
  background: 'ink',
  backgroundColor: '#0a0a0a',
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
  contentWidth: 'narrow',
  contentAlign: 'center',
  layout: {
    padding: '0px',
    paddingBox: { mode: 'axis', top: 80, right: 0, bottom: 80, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [
    { type: 'Text', props: EYEBROW_PROPS },
    { type: 'Text', props: HEADING_PROPS },
    { type: 'Text', props: SUBHEADING_PROPS },
    { type: 'Button', props: CTA_BUTTON_PROPS },
  ] as SectionBlockProps['items'],
};
