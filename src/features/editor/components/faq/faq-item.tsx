import { useId, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { FaqItemProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';
import {
  FAQ_NO_OPEN_ITEM,
  useFaqAccordion,
} from '@/features/editor/components/faq/faq-accordion-context';

type FaqItemContentProps = Omit<FaqItemProps, 'question' | 'answer'> & {
  question?: SlotComponent;
  answer?: SlotComponent;
};

type FaqItemComponentProps = FaqItemContentProps & {
  id: string;
  puck: PuckContext;
};

const CHEVRON_BUTTON_CLASS =
  'inline-flex h-8 w-8 shrink-0 items-center justify-center rounded text-neutral-600 transition hover:bg-neutral-100 hover:text-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-current';

/**
 * Disclosure markup shared by the editor and the published page. The question
 * stays a real Text block on the canvas, so the trigger is a separate chevron
 * button instead of the whole row: one editable surface never has to act as a
 * toggle.
 */
function FaqRow({
  itemId,
  open,
  onToggle,
  question,
  answer,
}: {
  itemId: string;
  open: boolean;
  onToggle: () => void;
  question: ReactNode;
  answer: ReactNode;
}) {
  const triggerId = `${itemId}-faq-trigger`;
  const panelId = `${itemId}-faq-answer`;
  const questionId = `${itemId}-faq-question`;

  return (
    <div className="border-b border-neutral-200" data-faq-item={itemId}>
      <div className="flex items-start justify-between gap-4 py-5">
        {/* The trigger is named by the question it discloses, so a screen
            reader announces the question with the button. */}
        <div id={questionId} className="min-w-0 flex-1">
          {question}
        </div>
        <button
          type="button"
          id={triggerId}
          data-faq-toggle="true"
          aria-expanded={open}
          aria-controls={panelId}
          aria-labelledby={questionId}
          onClick={(event) => {
            // In the editor the row is a block: toggling must not also select it.
            event.stopPropagation();
            onToggle();
          }}
          className={CHEVRON_BUTTON_CLASS}
        >
          <ChevronDown
            aria-hidden="true"
            className={cn('h-5 w-5 transition-transform duration-200', open && 'rotate-180')}
          />
        </button>
      </div>
      <div id={panelId} role="region" aria-labelledby={triggerId} hidden={!open} className="pb-5">
        {answer}
      </div>
    </div>
  );
}

function FaqItemPublic({ id, question, answer }: FaqItemContentProps & { id: string }) {
  const accordion = useFaqAccordion();
  const open = accordion?.openId === id;
  const Question = question;
  const Answer = answer;

  return (
    <FaqRow
      itemId={id}
      open={open}
      onToggle={() => {
        accordion?.setOpenId(open ? FAQ_NO_OPEN_ITEM : id);
      }}
      question={Question ? <Question /> : null}
      answer={Answer ? <Answer /> : null}
    />
  );
}

function FaqItemEditor({ id, puck }: { id: string; puck: PuckContext }) {
  const accordion = useFaqAccordion();
  const open = accordion?.openId === id;

  return (
    <FaqRow
      itemId={id}
      open={open}
      onToggle={() => {
        accordion?.setOpenId(open ? FAQ_NO_OPEN_ITEM : id);
      }}
      question={<PuckSlot puck={puck} zone="question" minEmptyHeight={32} />}
      answer={<PuckSlot puck={puck} zone="answer" minEmptyHeight={40} />}
    />
  );
}

/**
 * One question of an FAQ preset: an inline Text question plus a disclosure
 * panel holding the inline Text answer. The row is internal to the presets and
 * stays out of both palettes.
 */
export function FaqItem({ id, puck, ...props }: FaqItemComponentProps) {
  const fallbackId = useId();
  const itemId = id || fallbackId;

  if (!puck.isEditing) {
    return <FaqItemPublic id={itemId} {...props} />;
  }
  return <FaqItemEditor id={itemId} puck={puck} />;
}
