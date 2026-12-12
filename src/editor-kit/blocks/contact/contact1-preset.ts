import type {
  FormBlockProps,
  FormButtonBlockProps,
  FormInputBlockProps,
  FormTextareaBlockProps,
  LayoutFieldProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { FORM_FIELD_STYLE_DEFAULTS } from '@/features/editor/utils/form-style-utils';

const BASE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'center',
};

const EYEBROW_PROPS: TextProps = {
  content: 'Contact',
  as: 'p',
  align: 'center',
  size: 'sm',
  sizePreset: 'eyebrow',
  textTransform: 'uppercase',
  letterSpacingPx: 1,
  color: '#525252',
  maxWidthPx: 672,
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'all', top: 0, right: 0, bottom: 12, left: 0 },
  },
};

const HEADING_PROPS: TextProps = {
  content: 'Get in touch',
  as: 'h2',
  align: 'center',
  size: 'base',
  sizePreset: 'section-title',
  color: '#000000',
  maxWidthPx: 672,
  layout: BASE_LAYOUT,
};

const DESCRIPTION_PROPS: TextProps = {
  content:
    'Have a question or want to discuss a project? Send us a message and our team will respond promptly.',
  as: 'p',
  align: 'center',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  maxWidthPx: 672,
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'all', top: 12, right: 0, bottom: 32, left: 0 },
  },
};

const NAME_INPUT_PROPS: FormInputBlockProps = {
  label: 'Name',
  name: 'name',
  placeholder: 'Your full name',
  type: 'text',
  required: true,
  description: '',
  ...FORM_FIELD_STYLE_DEFAULTS,
  layout: BASE_LAYOUT,
};

const EMAIL_INPUT_PROPS: FormInputBlockProps = {
  label: 'Email',
  name: 'email',
  placeholder: 'you@example.com',
  type: 'email',
  required: true,
  description: '',
  ...FORM_FIELD_STYLE_DEFAULTS,
  layout: BASE_LAYOUT,
};

const SUBJECT_INPUT_PROPS: FormInputBlockProps = {
  label: 'Subject (Optional)',
  name: 'subject',
  placeholder: 'How can we help?',
  type: 'text',
  required: false,
  description: '',
  ...FORM_FIELD_STYLE_DEFAULTS,
  layout: BASE_LAYOUT,
};

const MESSAGE_TEXTAREA_PROPS: FormTextareaBlockProps = {
  label: 'Message',
  name: 'message',
  placeholder: 'Tell us more about your inquiry...',
  rows: 4,
  required: true,
  description: '',
  ...FORM_FIELD_STYLE_DEFAULTS,
  layout: BASE_LAYOUT,
};

const SUBMIT_BUTTON_PROPS: FormButtonBlockProps = {
  label: 'Send message',
  icon: '',
  iconPosition: 'end',
  variant: 'solid',
  color: 'primary',
  size: 'md',
  borderRadius: 'md',
  align: 'center',
  submitMode: 'action',
  actionType: 'contact',
  redirectUrl: '',
  successMessage: 'Thank you for your message. We will get back to you shortly.',
  errorMessage: 'Unable to send your message right now. Please try again.',
  layout: {
    ...BASE_LAYOUT,
    fitContent: true,
    paddingBox: { mode: 'all', top: 8, right: 0, bottom: 0, left: 0 },
  },
};

const CONTACT_FORM_PROPS: FormBlockProps = {
  background: 'surface',
  backgroundColor: '#ffffff',
  heightMode: 'auto',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: '#e5e7eb',
  borderRadius: 8,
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
  gap: 16,
  items: [
    { type: 'FormInputBlock', props: NAME_INPUT_PROPS },
    { type: 'FormInputBlock', props: EMAIL_INPUT_PROPS },
    { type: 'FormInputBlock', props: SUBJECT_INPUT_PROPS },
    { type: 'FormTextareaBlock', props: MESSAGE_TEXTAREA_PROPS },
    { type: 'FormButtonBlock', props: SUBMIT_BUTTON_PROPS },
  ] as FormBlockProps['items'],
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'all', top: 32, right: 32, bottom: 32, left: 32 },
  },
};

/**
 * Contact 1 rebuilt as a Section preset composed strictly from core blocks
 * (SectionBlock -> inline-editable Text header + FormBlock with field blocks).
 */
export const CONTACT1_PRESET: SectionBlockProps = {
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
  contentAlign: 'center',
  layout: {
    padding: '0px',
    paddingBox: { mode: 'axis', top: 64, right: 0, bottom: 64, left: 0 },
    widthPercent: 100,
    align: 'center',
  },
  items: [
    { type: 'Text', props: EYEBROW_PROPS },
    { type: 'Text', props: HEADING_PROPS },
    { type: 'Text', props: DESCRIPTION_PROPS },
    { type: 'FormBlock', props: CONTACT_FORM_PROPS },
  ] as SectionBlockProps['items'],
};
