import type { LayoutFieldProps, SectionBlockProps } from '@/features/editor/types';
import {
  FIT_BOX_LAYOUT,
  GROWING_BOX_LAYOUT,
  boxWith,
} from '@/editor-kit/blocks/column/box-defaults';

/**
 * Side cells own a fifth of the bar; the middle cell takes the rest. Exact
 * percentages can't overflow the row once the 16px gaps are added, which is why
 * the centre grows instead of claiming a fixed 60%.
 */
const SIDE_CELL_LAYOUT: LayoutFieldProps = {
  ...FIT_BOX_LAYOUT,
  fitContent: false,
  grow: false,
  widthPercent: 20,
};

/** The centre cell absorbs the space the side cells leave. */
const CENTRE_CELL_LAYOUT: LayoutFieldProps = { ...GROWING_BOX_LAYOUT };

/**
 * Shared cell alignment: the logo hugs the left edge, the links sit in the
 * middle and the call to action hugs the right edge, all vertically centred.
 */
const SIDE_START = { verticalAlign: 'center', horizontalAlign: 'start' } as const;
const CENTRE = { verticalAlign: 'center', horizontalAlign: 'center' } as const;
const SIDE_END = { verticalAlign: 'center', horizontalAlign: 'end' } as const;

/**
 * Palette preset for a navbar. It is a real Section wrapping a Column
 * collection of three Boxes, so every part is editable with the normal Section,
 * Column, Logo, Nav Links and Button controls instead of a single monolithic
 * navbar block.
 *
 * Cells are sized, not fit-to-content: a fit cell hugs its block, so the cell
 * alignment options would have no room to move anything in the editor or the
 * published page.
 */
export const NAVBAR_DEFAULT_PROPS: SectionBlockProps = {
  anchorId: '',
  background: 'surface',
  backgroundColor: '',
  heightMode: 'auto',
  borderWidth: 1,
  borderStyle: 'solid',
  borderColor: '#e5e7eb',
  borderRadius: 0,
  borderRadiusFull: false,
  boxShadow: 'none',
  widthMode: 'fill',
  // Sticky chrome: the bar stays at the top while the page scrolls.
  position: 'sticky',
  insetTop: 0,
  insetRight: undefined,
  insetBottom: undefined,
  insetLeft: undefined,
  zIndex: 50,
  overflow: 'visible',
  layout: {
    padding: '0px',
    paddingBox: { mode: 'axis', top: 12, right: 24, bottom: 12, left: 24 },
    widthPercent: 100,
    align: 'center',
  },
  responsive: {
    tablet: {
      paddingBox: { mode: 'axis', top: 12, right: 16, bottom: 12, left: 16 },
    },
    mobile: {
      paddingBox: { mode: 'axis', top: 10, right: 12, bottom: 10, left: 12 },
    },
  },
  items: [
    {
      type: 'ColumnGroupBlock',
      props: {
        direction: 'row',
        justify: 'between',
        alignItems: 'center',
        gap: 16,
        stackOnMobile: true,
        responsive: {
          mobile: { gap: 12 },
        },
        layout: {
          padding: '0px',
          paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
          widthPercent: 100,
          align: 'center',
        },
        items: [
          boxWith(
            {
              type: 'LogoBlock',
              props: {
                text: 'Brand',
                imageUrl: '',
                alt: '',
                href: '/',
                target: '_self',
                heightPx: 32,
                layout: FIT_BOX_LAYOUT,
              },
            },
            SIDE_CELL_LAYOUT,
            SIDE_START
          ),
          boxWith(
            {
              type: 'NavLinksBlock',
              props: {
                items: [
                  { label: 'Home', href: '#home', target: '_self' },
                  { label: 'About', href: '#about', target: '_self' },
                  { label: 'Contact', href: '#contact', target: '_self' },
                ],
                direction: 'row',
                gap: 24,
                align: 'center',
                wrap: true,
                size: 'base',
                ariaLabel: 'Primary',
                color: '',
                responsive: {
                  mobile: { direction: 'column', gap: 12, align: 'center' },
                },
                layout: FIT_BOX_LAYOUT,
              },
            },
            CENTRE_CELL_LAYOUT,
            CENTRE
          ),
          boxWith(
            {
              type: 'Button',
              props: {
                label: 'Get started',
                icon: '',
                iconPosition: 'end',
                variant: 'solid',
                color: 'primary',
                size: 'md',
                borderRadius: 'md',
                align: 'left',
                action: 'link',
                href: '/contact',
                target: '_self',
                anchorId: '',
                layout: FIT_BOX_LAYOUT,
              },
            },
            SIDE_CELL_LAYOUT,
            SIDE_END
          ),
        ],
      },
    },
  ] as SectionBlockProps['items'],
};
