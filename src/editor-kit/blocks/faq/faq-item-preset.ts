import type { FaqItemProps, LayoutFieldProps, TextProps } from '@/features/editor/types';

/** The row owns the vertical rhythm, so both Text blocks stay flush. */
const FAQ_TEXT_LAYOUT: LayoutFieldProps = {
  padding: '0px',
  paddingBox: { mode: 'all', top: 0, right: 0, bottom: 0, left: 0 },
  widthPercent: 100,
  align: 'left',
};

const QUESTION_PROPS: TextProps = {
  content: 'New question?',
  // Question and answer are Text blocks so both are edited inline on the
  // canvas; the named scales reproduce the disclosure typography.
  as: 'h3',
  align: 'left',
  size: 'base',
  sizePreset: 'faq-question',
  color: '#000000',
  layout: FAQ_TEXT_LAYOUT,
};

const ANSWER_PROPS: TextProps = {
  content: 'Provide a clear, concise answer here.',
  as: 'p',
  align: 'left',
  size: 'base',
  sizePreset: 'faq-answer',
  color: '#525252',
  layout: FAQ_TEXT_LAYOUT,
};

export type FaqSeed = {
  question: string;
  answer: string;
};

/** Builds the single inline Text block that fills a question or answer slot. */
function faqTextSlot(props: TextProps): FaqItemProps['question'] {
  return [{ type: 'Text', props }] as FaqItemProps['question'];
}

/** Builds a row node for the FAQ presets. */
export function createFaqItemNode(seed: FaqSeed): {
  type: 'FaqItem';
  props: FaqItemProps;
} {
  return {
    type: 'FaqItem',
    props: {
      question: faqTextSlot({ ...QUESTION_PROPS, content: seed.question }),
      answer: faqTextSlot({ ...ANSWER_PROPS, content: seed.answer }),
    },
  };
}

/**
 * Props for a freshly inserted row. `insert` copies these defaults and
 * `populateIds` assigns ids to both nested Text blocks, so a new row is
 * immediately editable inline.
 */
export const FAQ_ITEM_DEFAULT_PROPS: FaqItemProps = {
  question: faqTextSlot(QUESTION_PROPS),
  answer: faqTextSlot(ANSWER_PROPS),
};
