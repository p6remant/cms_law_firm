import type { FeatureHighlightProps, LayoutFieldProps, TextProps } from '@/features/editor/types';

/** The card owns the row gap, so the single copy line stays flush. */
const ROW_TEXT_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

const ROW_TEXT_PROPS: TextProps = {
  content: 'New benefit',
  as: 'p',
  align: 'left',
  size: 'sm',
  fontSizePx: 14,
  lineHeight: 1.625,
  color: '#262626',
  layout: ROW_TEXT_LAYOUT,
};

/** Builds the single inline Text block that fills a checklist row. */
function featureTextSlot(props: TextProps): FeatureHighlightProps['items'] {
  return [{ type: 'Text', props }] as FeatureHighlightProps['items'];
}

/**
 * Props for a freshly inserted checklist row. The row style itself comes from
 * the list (`variant="inline"`), so only the copy lives here.
 */
export const CTA_FEATURE_DEFAULT_PROPS: FeatureHighlightProps = {
  icon: 'check-circle',
  items: featureTextSlot(ROW_TEXT_PROPS),
};

/** Builds a checklist row node for the CTA Split preset. */
export function createCtaFeatureNode(text: string): {
  type: 'FeatureHighlight';
  props: FeatureHighlightProps;
} {
  return {
    type: 'FeatureHighlight',
    props: {
      icon: 'check-circle',
      items: featureTextSlot({ ...ROW_TEXT_PROPS, content: text }),
    },
  };
}
