import type { LayoutFieldProps, SectionBlockProps, TextProps } from '@/features/editor/types';
import {
  createTeamMemberNode,
  type TeamMemberSeed,
} from '@/editor-kit/blocks/team/team-member-preset';

/** Full-width header block; the section owns the band and the reading column. */
const HEADER_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

const EYEBROW_LAYOUT: LayoutFieldProps = {
  ...HEADER_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 8, left: 0 },
};

const DESCRIPTION_LAYOUT: LayoutFieldProps = {
  ...HEADER_LAYOUT,
  paddingBox: { mode: 'all', top: 12, right: 0, bottom: 0, left: 0 },
};

const EYEBROW_PROPS: TextProps = {
  content: 'Our attorneys',
  as: 'p',
  align: 'left',
  size: 'sm',
  // The `eyebrow` scale owns the 12px size; case and tracking are preset choices.
  sizePreset: 'eyebrow',
  textTransform: 'uppercase',
  letterSpacingPx: 1,
  color: '#525252',
  layout: EYEBROW_LAYOUT,
};

const TITLE_PROPS: TextProps = {
  content: 'Experienced legal leadership',
  // A Text block so the title is edited inline, while the preset type scale
  // keeps the responsive heading size and the h2 tag.
  as: 'h2',
  align: 'left',
  size: 'base',
  sizePreset: 'section-title',
  color: '#000000',
  layout: HEADER_LAYOUT,
};

const DESCRIPTION_PROPS: TextProps = {
  content:
    'Meet the dedicated partners and attorneys committed to delivering exceptional outcomes for our clients.',
  as: 'p',
  align: 'left',
  size: 'base',
  fontSizePx: 16,
  lineHeight: 1.625,
  color: '#525252',
  maxWidthPx: 672,
  layout: DESCRIPTION_LAYOUT,
};

/** Original Team copy, kept so the preset lands with real content. */
const MEMBER_SEEDS: TeamMemberSeed[] = [
  {
    name: 'Eleanor Vance, Esq.',
    role: 'Managing Partner — Corporate Law',
    bio: 'Over 20 years advising global enterprises on cross-border M&A and corporate governance.',
    imageUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Marcus Sterling, Esq.',
    role: 'Head of Commercial Litigation',
    bio: 'Trial lawyer with an extensive track record in high-stakes commercial disputes and arbitration.',
    imageUrl:
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'Sophia Chen, Esq.',
    role: 'Partner — Intellectual Property',
    bio: 'Protects technology portfolios, patents, and brand assets for leading innovators.',
    imageUrl:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=600&q=80',
  },
  {
    name: 'David Thorne, Esq.',
    role: 'Partner — Real Estate & Finance',
    bio: 'Represents institutional investors and developers in complex commercial real estate transactions.',
    imageUrl:
      'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=600&q=80',
  },
];

/**
 * Team as a Section preset.
 *
 * The section owns the band (surface, bottom hairline, page column, 64px
 * vertical padding) and the inspector. Inside it live three inline Text header
 * blocks plus the carousel; every card's name, role and bio are inline Text
 * blocks, so all copy is edited on the canvas.
 */
export const TEAM_DEFAULT_PROPS: SectionBlockProps = {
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
  items: [
    { type: 'Text', props: EYEBROW_PROPS },
    { type: 'Text', props: TITLE_PROPS },
    { type: 'Text', props: DESCRIPTION_PROPS },
    {
      type: 'TeamRoster',
      props: { items: MEMBER_SEEDS.map(createTeamMemberNode) },
    },
  ] as SectionBlockProps['items'],
};
