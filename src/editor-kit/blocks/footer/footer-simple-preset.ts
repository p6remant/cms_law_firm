import type {
  ColumnBlockProps,
  ColumnGroupBlockProps,
  DividerBlockProps,
  LayoutFieldProps,
  LogoBlockProps,
  NavLinksBlockProps,
  SectionBlockProps,
  TextProps,
} from '@/features/editor/types';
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
      },
    },
    {
      type: 'NavLinksBlock',
      props: {
        items: [
          { label: 'Facebook', href: 'https://facebook.com', target: '_blank' },
          { label: 'Twitter', href: 'https://x.com', target: '_blank' },
          { label: 'LinkedIn', href: 'https://linkedin.com', target: '_blank' },
        ],
        direction: 'row',
        gap: 16,
        align: 'start',
        wrap: true,
        size: 'sm',
        color: '#d4d4d4',
        ariaLabel: 'Social media',
        layout: {
          ...BASE_LAYOUT,
          paddingBox: { mode: 'all', top: 20, right: 0, bottom: 0, left: 0 },
        },
      } satisfies NavLinksBlockProps,
    },
  ] as ColumnBlockProps['items'],
};

const CONTACT_COLUMN: ColumnBlockProps = {
  ...boxDefaults(GROWING_BOX_LAYOUT),
  horizontalAlign: 'start',
  verticalAlign: 'start',
  items: [
    { type: 'Text', props: { ...HEADING_PROPS, content: 'Contact Us' } },
    {
      type: 'Text',
      props: {
        ...MUTED_TEXT_PROPS,
        content: '123 Business Avenue, Suite 100\nCity, State 12345',
        layout: {
          ...BASE_LAYOUT,
          paddingBox: { mode: 'all', top: 0, right: 0, bottom: 12, left: 0 },
        },
      },
    },
    {
      type: 'Text',
      props: {
        ...MUTED_TEXT_PROPS,
        content: '+1 (555) 000-0000',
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
        content: 'contact@example.com',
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
    { type: 'ColumnBlock', props: CONTACT_COLUMN },
    buildLinkColumn('Quick Links', [
      { label: 'Home', href: '/', target: '_self' },
      { label: 'About Us', href: '/about', target: '_self' },
      { label: 'Services', href: '/services', target: '_self' },
      { label: 'Products', href: '/products', target: '_self' },
      { label: 'Contact', href: '/contact', target: '_self' },
    ]),
    buildLinkColumn('Resources', [
      { label: 'Blog', href: '/blog', target: '_self' },
      { label: 'Help Center', href: '/help', target: '_self' },
      { label: 'Privacy Policy', href: '/privacy', target: '_self' },
      { label: 'Terms of Service', href: '/terms', target: '_self' },
    ]),
  ] as ColumnGroupBlockProps['items'],
  direction: 'row',
  justify: 'start',
  alignItems: 'start',
  gap: 32,
  layout: BASE_LAYOUT,
};

const DIVIDER_PROPS: DividerBlockProps = {
  style: 'solid',
  thicknessPx: 1,
  color: '#262626',
  layout: {
    ...BASE_LAYOUT,
    paddingBox: { mode: 'axis', top: 40, right: 0, bottom: 24, left: 0 },
  },
};

const BOTTOM_BAR_PROPS: ColumnGroupBlockProps = {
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
          ],
          direction: 'row',
          gap: 24,
          align: 'end',
          wrap: true,
          size: 'sm',
          color: '#d4d4d4',
          ariaLabel: 'Footer navigation',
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
 * Footer Simple rebuilt as a Section preset composed strictly from core blocks
 * (Columns, ColumnBlock, LogoBlock, Text, NavLinksBlock, DividerBlock, ColumnGroupBlock).
 */
export const FOOTER_SIMPLE_PRESET: SectionBlockProps = {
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
    { type: 'ColumnGroupBlock', props: MAIN_ROW },
    { type: 'DividerBlock', props: DIVIDER_PROPS },
    { type: 'ColumnGroupBlock', props: BOTTOM_BAR_PROPS },
  ] as SectionBlockProps['items'],
};
