import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { FeatureHighlightListProps } from '@/features/editor/types';

type FeatureHighlightListContentProps = Omit<FeatureHighlightListProps, 'items'> & {
  items?: SlotComponent;
};

type FeatureHighlightListComponentProps = FeatureHighlightListContentProps & {
  id: string;
  puck: PuckContext;
};

/** The split list's rhythm: 32px above the rows, 20px between them. */
const LIST_CLASS = 'mt-8 flex flex-col gap-5';

function FeatureHighlightListPublic({ items }: FeatureHighlightListContentProps) {
  const Items = items;
  return Items ? <Items className={LIST_CLASS} /> : null;
}

function FeatureHighlightListEditor({ puck }: FeatureHighlightListComponentProps) {
  return <PuckSlot puck={puck} zone="items" className={LIST_CLASS} minEmptyHeight={120} />;
}

/**
 * Row list of the Features Split preset.
 *
 * Each row is a `FeatureHighlight` block whose title and description are inline
 * Text blocks, so all row copy is edited directly on the canvas. Rows are added,
 * reordered and removed from the block's inspector list; this block only owns
 * the list spacing and stays out of both palettes.
 */
export function FeatureHighlightList({ puck, ...props }: FeatureHighlightListComponentProps) {
  if (!puck.isEditing) {
    return <FeatureHighlightListPublic {...props} />;
  }
  return <FeatureHighlightListEditor {...props} puck={puck} />;
}
