import type {
  FeatureCardProps,
  FeatureIconName,
  LayoutFieldProps,
  TextProps,
} from '@/features/editor/types';

/**
 * Text layout for a card's copy: the card owns the padding, each Text block
 * only adds the small gap between the title and the description.
 */
const CARD_TEXT_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

const CARD_TITLE_LAYOUT: LayoutFieldProps = {
  ...CARD_TEXT_LAYOUT,
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 8, left: 0 },
};

const CARD_TITLE_PROPS: TextProps = {
  content: 'New capability',
  // Title and body are Text blocks so both are edited inline on the canvas; the
  // named scales reproduce the card typography through responsive classes.
  as: 'h3',
  align: 'left',
  size: 'base',
  sizePreset: 'card-title',
  color: '#000000',
  layout: CARD_TITLE_LAYOUT,
};

const CARD_BODY_PROPS: TextProps = {
  content: 'Describe how this capability supports clear execution.',
  as: 'p',
  align: 'left',
  size: 'base',
  sizePreset: 'card-body',
  color: '#525252',
  layout: CARD_TEXT_LAYOUT,
};

/** Builds the two inline Text blocks that make up a card's copy. */
function cardTextItems(title: string, description: string): FeatureCardProps['items'] {
  return [
    { type: 'Text', props: { ...CARD_TITLE_PROPS, content: title } },
    { type: 'Text', props: { ...CARD_BODY_PROPS, content: description } },
  ] as FeatureCardProps['items'];
}

/**
 * Props for a freshly inserted card. `insert` copies these defaults and
 * `populateIds` assigns ids to both nested Text blocks, so a new card is
 * immediately editable inline.
 */
export const FEATURE_CARD_DEFAULT_PROPS: FeatureCardProps = {
  icon: 'check-circle',
  items: cardTextItems(CARD_TITLE_PROPS.content, CARD_BODY_PROPS.content),
};

/** Builds a card node for the Features Grid preset. */
export function createFeatureCardNode(
  icon: FeatureIconName,
  title: string,
  description: string
): { type: 'FeatureCard'; props: FeatureCardProps } {
  return {
    type: 'FeatureCard',
    props: { icon, items: cardTextItems(title, description) },
  };
}
