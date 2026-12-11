import type {
  ColumnBlockProps,
  ColumnGroupBlockProps,
  FormBlockProps,
  FormButtonBlockProps,
  FormInputBlockProps,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { FORM_FIELD_STYLE_DEFAULTS } from '@/features/editor/utils/form-style-utils';
import {
  FIT_BOX_LAYOUT,
  GROWING_BOX_LAYOUT,
  boxWith,
} from '@/editor-kit/blocks/column/box-defaults';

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

const EYEBROW_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 12, left: 0 },
};

const DESCRIPTION_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 16, right: 0, bottom: 0, left: 0 },
};

const DISCLAIMER_LAYOUT: LayoutFieldProps = {
  ...BASE_LAYOUT,
  paddingBox: { mode: 'all', top: 12, right: 0, bottom: 0, left: 0 },
};

const EYEBROW_PROPS: TextProps = {
  content: 'Newsletter',
  as: 'p',
  align: 'left',
  size: 'sm',
  // The `eyebrow` scale owns the 12px size; case is a preset choice.
  sizePreset: 'eyebrow',
  textTransform: 'uppercase',
  color: '#525252',
  layout: EYEBROW_LAYOUT,
};

const HEADING_PROPS: TextProps = {
  content: 'Stay informed with our latest updates',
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
    'Subscribe to receive curated insights, announcements, and resources delivered directly to your inbox.',
  as: 'p',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  maxWidthPx: 672,
  layout: DESCRIPTION_LAYOUT,
};

const DISCLAIMER_PROPS: TextProps = {
  content: 'We respect your privacy. Unsubscribe at any time.',
  as: 'p',
  align: 'left',
  size: 'sm',
  fontSizePx: 12,
  lineHeight: 1.5,
  color: '#525252',
  layout: DISCLAIMER_LAYOUT,
};

/** A real form field, so submissions run through the shared form pipeline. */
const EMAIL_FIELD_PROPS: FormInputBlockProps = {
  label: 'Email',
  name: 'email',
  placeholder: 'Enter your email address',
  type: 'email',
  required: true,
  description: '',
  ...FORM_FIELD_STYLE_DEFAULTS,
  layout: { ...BASE_LAYOUT },
};

const SUBSCRIBE_BUTTON_PROPS: FormButtonBlockProps = {
  label: 'Subscribe',
  icon: '',
  iconPosition: 'end',
  variant: 'solid',
  color: 'primary',
  size: 'md',
  borderRadius: 'md',
  fullWidth: false,
  align: 'left',
  submitMode: 'action',
  actionType: 'contact',
  redirectUrl: '',
  successMessage: '',
  errorMessage: '',
  layout: { ...FIT_BOX_LAYOUT, align: 'left' },
};

/**
 * Fit-to-content box that stays left-aligned. `FIT_BOX_LAYOUT` centres via auto
 * margins, which would separate sibling buttons in a flex row.
 */
const LEFT_FIT_BOX_LAYOUT: LayoutFieldProps = { ...FIT_BOX_LAYOUT, align: 'left' };

/**
 * Field and button share one row. The row aligns its cells to the bottom, and
 * the button cell in turn pins its content to the bottom edge: the input cell is
 * taller because its label sits above the control, so a top-aligned button would
 * float above the input's baseline.
 */
const SUBSCRIBE_ROW_PROPS: ColumnGroupBlockProps = {
  items: [
    boxWith({ type: 'FormInputBlock', props: EMAIL_FIELD_PROPS }, GROWING_BOX_LAYOUT),
    boxWith({ type: 'FormButtonBlock', props: SUBSCRIBE_BUTTON_PROPS }, LEFT_FIT_BOX_LAYOUT, {
      verticalAlign: 'end',
    }),
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'end',
  gap: 12,
  layout: { ...BASE_LAYOUT },
};

const SUBSCRIBE_FORM_PROPS: FormBlockProps = {
  background: 'none',
  backgroundColor: '',
  heightMode: 'auto',
  borderWidth: 0,
  borderStyle: 'solid',
  borderColor: '',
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
  contentWidth: 'full',
  gap: 12,
  items: [{ type: 'ColumnGroupBlock', props: SUBSCRIBE_ROW_PROPS }] as FormBlockProps['items'],
  layout: { ...BASE_LAYOUT },
};

const COPY_BOX_PROPS: ColumnBlockProps = {
  items: [
    { type: 'Text', props: EYEBROW_PROPS },
    { type: 'Text', props: HEADING_PROPS },
    { type: 'Text', props: DESCRIPTION_PROPS },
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

const ACTION_BOX_PROPS: ColumnBlockProps = {
  items: [
    { type: 'FormBlock', props: SUBSCRIBE_FORM_PROPS },
    { type: 'Text', props: DISCLAIMER_PROPS },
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

const BANNER_PROPS: ColumnGroupBlockProps = {
  items: [
    { type: 'ColumnBlock', props: COPY_BOX_PROPS },
    { type: 'ColumnBlock', props: ACTION_BOX_PROPS },
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'center',
  gap: 64,
  layout: { ...BASE_LAYOUT },
};

/**
 * CTA Banner as a Section preset.
 *
 * The section owns the band (surface, bottom hairline, page column, 64px
 * vertical padding) and the inspector. Inside it a two-column row holds inline
 * Text copy beside a real newsletter form, so submissions use the same pipeline
 * as any other form block.
 */
export const CTA1_DEFAULT_PROPS: SectionBlockProps = {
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
  items: [{ type: 'ColumnGroupBlock', props: BANNER_PROPS }] as SectionBlockProps['items'],
};
