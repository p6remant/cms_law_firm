import type { LayoutFieldProps, TeamMemberProps, TextProps } from '@/features/editor/types';

/**
 * Card copy layouts: the card owns the padding and the photo gap, each Text
 * block only adds the small rhythm between name, role and bio.
 */
const CARD_TEXT_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

const NAME_LAYOUT: LayoutFieldProps = {
  ...CARD_TEXT_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 2, left: 0 },
};

const ROLE_LAYOUT: LayoutFieldProps = {
  ...CARD_TEXT_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 10, left: 0 },
};

const NAME_PROPS: TextProps = {
  content: 'New team member',
  // Name, role and bio are Text blocks so all card copy is edited inline; the
  // named scale reproduces the old card title size.
  as: 'h3',
  align: 'left',
  size: 'base',
  sizePreset: 'card-title',
  color: '#000000',
  layout: NAME_LAYOUT,
};

const ROLE_PROPS: TextProps = {
  content: 'Role or practice area',
  as: 'p',
  align: 'left',
  size: 'sm',
  fontSizePx: 12,
  // Matches `text-xs` line-height (1rem) so the label keeps the old rhythm.
  lineHeight: 1.3333,
  fontWeight: 500,
  color: '#525252',
  layout: ROLE_LAYOUT,
};

const BIO_PROPS: TextProps = {
  content: 'Add a short introduction covering experience and focus areas.',
  as: 'p',
  align: 'left',
  size: 'sm',
  fontSizePx: 14,
  lineHeight: 1.625,
  color: '#525252',
  layout: CARD_TEXT_LAYOUT,
};

export type TeamMemberSeed = {
  name: string;
  role: string;
  bio: string;
  imageUrl: string;
};

/** Builds the single inline Text block that fills a card slot. */
function memberTextSlot(props: TextProps): TeamMemberProps['name'] {
  return [{ type: 'Text', props }] as TeamMemberProps['name'];
}

/** Builds a card node for the Team preset. */
export function createTeamMemberNode(seed: TeamMemberSeed): {
  type: 'TeamMember';
  props: TeamMemberProps;
} {
  return {
    type: 'TeamMember',
    props: {
      imageUrl: seed.imageUrl,
      alt: seed.name,
      name: memberTextSlot({ ...NAME_PROPS, content: seed.name }),
      role: memberTextSlot({ ...ROLE_PROPS, content: seed.role }),
      bio: memberTextSlot({ ...BIO_PROPS, content: seed.bio }),
    },
  };
}

/**
 * Props for a freshly inserted card. `insert` copies these defaults and
 * `populateIds` assigns ids to the nested Text blocks, so a new card is
 * immediately editable inline.
 */
export const TEAM_MEMBER_DEFAULT_PROPS: TeamMemberProps = {
  imageUrl: '',
  alt: '',
  name: memberTextSlot(NAME_PROPS),
  role: memberTextSlot(ROLE_PROPS),
  bio: memberTextSlot(BIO_PROPS),
};
