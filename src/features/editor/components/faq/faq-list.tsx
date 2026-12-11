import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { FaqListProps } from '@/features/editor/types';
import { FaqAccordionContext } from '@/features/editor/components/faq/faq-accordion-context';
import { useFaqAccordionState } from '@/features/editor/components/faq/faq-accordion-state';
import { FaqListChrome } from '@/features/editor/components/faq/faq-list-chrome';

type FaqListContentProps = Omit<FaqListProps, 'items'> & {
  items?: SlotComponent;
};

type FaqListComponentProps = FaqListContentProps & {
  id: string;
  puck: PuckContext;
};

function FaqListPublic({ items, ...chrome }: FaqListContentProps) {
  const Items = items;
  const { rootRef, value } = useFaqAccordionState();

  return (
    <FaqListChrome {...chrome} rootRef={rootRef}>
      <FaqAccordionContext.Provider value={value}>
        {Items ? <Items /> : null}
      </FaqAccordionContext.Provider>
    </FaqListChrome>
  );
}

function FaqListEditor({ puck, separated, dividerColor, iconColor }: FaqListComponentProps) {
  const { rootRef, value } = useFaqAccordionState();

  return (
    <FaqListChrome
      separated={separated}
      dividerColor={dividerColor}
      iconColor={iconColor}
      rootRef={rootRef}
    >
      <FaqAccordionContext.Provider value={value}>
        <PuckSlot puck={puck} zone="items" minEmptyHeight={120} />
      </FaqAccordionContext.Provider>
    </FaqListChrome>
  );
}

/**
 * FAQ question list.
 *
 * Each row is a `FaqItem` whose question and answer slots hold blocks, so all
 * copy is edited directly on the canvas. Rows are added, reordered and removed
 * from the block's inspector list. The list owns the separators and the
 * single-open behaviour.
 */
export function FaqList({ puck, ...props }: FaqListComponentProps) {
  if (!puck.isEditing) {
    return <FaqListPublic {...props} />;
  }
  return <FaqListEditor {...props} puck={puck} />;
}
