import type {
  ColumnBlockProps,
  ColumnGroupBlockProps,
  DividerBlockProps,
  FormBlockProps,
  FormButtonBlockProps,
  FormInputBlockProps,
  LayoutFieldProps,
  LogoBlockProps,
  NavLinksBlockProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
import { FORM_FIELD_STYLE_DEFAULTS } from '@/features/editor/utils/form-style-utils';
import {
  FIT_BOX_LAYOUT,
  GROWING_BOX_LAYOUT,
  boxDefaults,
  boxWith,
} from '@/editor-kit/blocks/column/box-defaults';

const BASE_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

const HEADING_PROPS: TextProps = {
  content: '',
  as: 'h3',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  fontWeight: 600,
  color: '#ffffff',
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'all', top: 0, right: 0, bottom: 16, left: 0 },
  },
};

const MUTED_TEXT_PROPS: TextProps = {
  content: '',
  as: 'p',
  align: 'left',
  size: 'sm',
  fontSizePx: 14,
  lineHeight: 1.6,
  color: '#a3a3a3',
  layout: BASE_LAYOUT,
};

const NEWSLETTER_EMAIL_PROPS: FormInputBlockProps = {
  label: '',
  name: 'email',
  placeholder: 'Enter your email',
  type: 'email',
  required: true,
  description: '',
  ...FORM_FIELD_STYLE_DEFAULTS,
  surfaceColor: '#000000',
  surfaceBorderColor: '#404040',
  surfaceRadius: 4,
  fieldColor: '#ffffff',
  placeholderColor: '#737373',
  layout: { ...BASE_LAYOUT },
};

const NEWSLETTER_SUBMIT_PROPS: FormButtonBlockProps = {
  label: 'Subscribe',
  icon: '',
  iconPosition: 'end',
  variant: 'solid',
  color: 'secondary',
  size: 'md',
  borderRadius: 'sm',
  align: 'left',
  submitMode: 'action',
  actionType: 'subscribe',
  redirectUrl: '',
  successMessage: 'Thank you for subscribing.',
  errorMessage: '',
  layout: { ...BASE_LAYOUT, fitContent: true },
};

const NEWSLETTER_FORM_ROW: ColumnGroupBlockProps = {
  items: [
    boxWith({ type: 'FormInputBlock', props: NEWSLETTER_EMAIL_PROPS }, GROWING_BOX_LAYOUT, {
      horizontalAlign: 'stretch',
      verticalAlign: 'center',
    }),
    boxWith({ type: 'FormButtonBlock', props: NEWSLETTER_SUBMIT_PROPS }, FIT_BOX_LAYOUT, {
      horizontalAlign: 'end',
      verticalAlign: 'center',
    }),
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'center',
  gap: 12,
  layout: { ...BASE_LAYOUT },
};

const NEWSLETTER_FORM_PROPS: FormBlockProps = {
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
  items: [{ type: 'ColumnGroupBlock', props: NEWSLETTER_FORM_ROW }] as FormBlockProps['items'],
  layout: { ...BASE_LAYOUT },
};

const NEWSLETTER_COPY_COLUMN: ColumnBlockProps = {
  ...boxDefaults(GROWING_BOX_LAYOUT),
  horizontalAlign: 'start',
  verticalAlign: 'center',
  items: [
    {
      type: 'Text',
      props: {
        ...HEADING_PROPS,
        as: 'h2',
        fontSizePx: 18,
        content: 'Subscribe to our newsletter',
        layout: {
          ...BASE_LAYOUT,
          paddingBox: { mode: 'all', top: 0, right: 0, bottom: 6, left: 0 },
        },
      },
    },
    {
      type: 'Text',
      props: {
        ...MUTED_TEXT_PROPS,
        content: 'Stay up to date with the latest updates, insights, and announcements.',
      },
    },
  ] as ColumnBlockProps['items'],
};

const NEWSLETTER_STRIP: ColumnGroupBlockProps = {
  items: [
    { type: 'ColumnBlock', props: NEWSLETTER_COPY_COLUMN },
    boxWith(
      { type: 'FormBlock', props: NEWSLETTER_FORM_PROPS },
      { ...BASE_LAYOUT, widthPercent: 42 },
      { horizontalAlign: 'stretch', verticalAlign: 'center' }
    ),
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'between',
  alignItems: 'center',
  gap: 32,
  layout: BASE_LAYOUT,
};

const LOGO_PROPS: LogoBlockProps = {
  text: 'LOGO',
  textColor: '#ffffff',
  imageUrl: '',
  alt: 'Brand logo',
  href: '/',
  target: '_self',
  heightPx: 32,
  layout: {
    ...BASE_LAYOUT,
    fitContent: true,
    paddingBox: { mode: 'all', top: 0, right: 0, bottom: 16, left: 0 },
  },
};

const BRAND_COLUMN: ColumnBlockProps = {
  ...boxDefaults(GROWING_BOX_LAYOUT),
  horizontalAlign: 'start',
  verticalAlign: 'start',
  items: [
    { type: 'LogoBlock', props: LOGO_PROPS },
    {
      type: 'Text',
      props: {
        ...MUTED_TEXT_PROPS,
        content:
          'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.',
        layout: {
          ...BASE_LAYOUT,
          paddingBox: { mode: 'all', top: 0, right: 0, bottom: 16, left: 0 },
        },
      },
    },
    {
      type: 'Text',
      props: {
        ...MUTED_TEXT_PROPS,
        content: '123 Business Avenue, Suite 100\nCity, State 12345',
        layout: {
          ...BASE_LAYOUT,
          paddingBox: { mode: 'all', top: 0, right: 0, bottom: 8, left: 0 },
        },
      },
    },
    {
      type: 'Text',
      props: {
        ...MUTED_TEXT_PROPS,
        content: '+1 (555) 000-0000\ncontact@example.com',
      },
    },
  ] as ColumnBlockProps['items'],
};

function buildLinkColumn(
  title: string,
  links: NavLinksBlockProps['items']
): { type: 'ColumnBlock'; props: ColumnBlockProps } {
  return {
    type: 'ColumnBlock',
    props: {
      ...boxDefaults(GROWING_BOX_LAYOUT),
      horizontalAlign: 'start',
      verticalAlign: 'start',
      items: [
        { type: 'Text', props: { ...HEADING_PROPS, content: title } },
        {
          type: 'NavLinksBlock',
          props: {
            items: links,
            direction: 'column',
            gap: 10,
            align: 'start',
            wrap: false,
            size: 'sm',
            color: '#d4d4d4',
            ariaLabel: title,
            layout: { ...BASE_LAYOUT },
          } satisfies NavLinksBlockProps,
        },
      ] as ColumnBlockProps['items'],
    },
  };
}

const MAIN_ROW: ColumnGroupBlockProps = {
  items: [
    { type: 'ColumnBlock', props: BRAND_COLUMN },
    buildLinkColumn('Product', [
      { label: 'Overview', href: '/', target: '_self' },
      { label: 'Features', href: '/features', target: '_self' },
      { label: 'Pricing', href: '/pricing', target: '_self' },
      { label: 'Releases', href: '/releases', target: '_self' },
    ]),
    buildLinkColumn('Resources', [
      { label: 'Documentation', href: '/docs', target: '_self' },
      { label: 'Guides', href: '/guides', target: '_self' },
      { label: 'Blog', href: '/blog', target: '_self' },
      { label: 'Help Center', href: '/help', target: '_self' },
    ]),
    buildLinkColumn('Company', [
      { label: 'About', href: '/about', target: '_self' },
      { label: 'Careers', href: '/careers', target: '_self' },
      { label: 'Contact', href: '/contact', target: '_self' },
      { label: 'Press', href: '/press', target: '_self' },
    ]),
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'start',
  gap: 32,
  layout: BASE_LAYOUT,
};

const TOP_DIVIDER: DividerBlockProps = {
  style: 'solid',
  thicknessPx: 1,
  color: '#262626',
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'axis', top: 40, right: 0, bottom: 40, left: 0 },
  },
};

const BOTTOM_DIVIDER: DividerBlockProps = {
  style: 'solid',
  thicknessPx: 1,
  color: '#262626',
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'axis', top: 40, right: 0, bottom: 24, left: 0 },
  },
};

const BOTTOM_BAR: ColumnGroupBlockProps = {
  items: [
    boxWith(
      {
        type: 'Text',
        props: {
          ...MUTED_TEXT_PROPS,
          content: '© 2026 Company Name. All rights reserved.',
        },
      },
      GROWING_BOX_LAYOUT,
      { horizontalAlign: 'start', verticalAlign: 'center' }
    ),
    boxWith(
      {
        type: 'NavLinksBlock',
        props: {
          items: [
            { label: 'Privacy Policy', href: '/privacy', target: '_self' },
            { label: 'Terms of Service', href: '/terms', target: '_self' },
            { label: 'LinkedIn', href: 'https://linkedin.com', target: '_blank' },
            { label: 'Twitter', href: 'https://x.com', target: '_blank' },
          ],
          direction: 'row',
          gap: 20,
          align: 'end',
          wrap: true,
          size: 'sm',
          color: '#d4d4d4',
          ariaLabel: 'Footer links and social',
          layout: { ...BASE_LAYOUT, fitContent: true },
        } satisfies NavLinksBlockProps,
      },
      FIT_BOX_LAYOUT,
      { horizontalAlign: 'end', verticalAlign: 'center' }
    ),
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'between',
  alignItems: 'center',
  gap: 16,
  layout: BASE_LAYOUT,
};

/**
 * Footer 2 rebuilt as a Section preset composed strictly from core blocks
 * (Newsletter FormBlock strip, Columns, ColumnBlock, LogoBlock, Text,
 * NavLinksBlock, DividerBlock, ColumnGroupBlock).
 */
export const FOOTER_2_PRESET: SectionBlockProps = {
  anchorId: '',
  background: 'ink',
  backgroundColor: '#000000',
  heightMode: 'auto',
  borderWidth: 1,
  borderStyle: 'solid',
  borderSides: 'top',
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
  items: [
    { type: 'ColumnGroupBlock', props: NEWSLETTER_STRIP },
    { type: 'DividerBlock', props: TOP_DIVIDER },
    { type: 'ColumnGroupBlock', props: MAIN_ROW },
    { type: 'DividerBlock', props: BOTTOM_DIVIDER },
    { type: 'ColumnGroupBlock', props: BOTTOM_BAR },
  ] as SectionBlockProps['items'],
};
