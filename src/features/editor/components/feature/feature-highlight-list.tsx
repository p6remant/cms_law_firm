import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { FeatureHighlightVariantContext } from '@/features/editor/components/feature/feature-highlight-context';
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
const FRAMED_LIST_CLASS = 'mt-8 flex flex-col gap-5';
/** The checklist card already supplies its padding, so the rows start flush. */
const INLINE_LIST_CLASS = 'flex flex-col gap-4';

function resolveVariant(variant: FeatureHighlightListProps['variant']) {
  return variant === 'inline' ? 'inline' : 'framed';
}

function resolveListClass(variant: FeatureHighlightListProps['variant']): string {
  return resolveVariant(variant) === 'inline' ? INLINE_LIST_CLASS : FRAMED_LIST_CLASS;
}

function FeatureHighlightListPublic({ items, variant }: FeatureHighlightListContentProps) {
  const Items = items;
  return (
    <FeatureHighlightVariantContext.Provider value={resolveVariant(variant)}>
      {Items ? <Items className={resolveListClass(variant)} /> : null}
    </FeatureHighlightVariantContext.Provider>
  );
}

function FeatureHighlightListEditor({ puck, variant }: FeatureHighlightListComponentProps) {
  return (
    <FeatureHighlightVariantContext.Provider value={resolveVariant(variant)}>
      <PuckSlot
        puck={puck}
        zone="items"
        className={resolveListClass(variant)}
        minEmptyHeight={120}
      />
    </FeatureHighlightVariantContext.Provider>
  );
}

/**
 * Row list used by the Features Split and CTA Split presets.
 *
 * Each row is a `FeatureHighlight` block whose copy is inline Text blocks, so
 * all row copy is edited directly on the canvas. Rows are added, reordered and
 * removed from the block's inspector list; this block only owns the list
 * spacing and row style, and stays out of both palettes.
 */
export function FeatureHighlightList({ puck, ...props }: FeatureHighlightListComponentProps) {
  if (!puck.isEditing) {
    return <FeatureHighlightListPublic {...props} />;
  }
  return <FeatureHighlightListEditor {...props} puck={puck} />;
}
