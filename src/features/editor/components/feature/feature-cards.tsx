import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import type { FeatureCardsProps } from '@/features/editor/types';

type FeatureCardsContentProps = Omit<FeatureCardsProps, 'items'> & {
  items?: SlotComponent;
};

type FeatureCardsComponentProps = FeatureCardsContentProps & {
  id: string;
  puck: PuckContext;
};

/** The original Features Grid card grid: 1 / 2 / 3 columns, 24px gutters. */
const GRID_CLASS = 'mt-12 grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-3';

function FeatureCardsPublic({ items }: FeatureCardsContentProps) {
  const Items = items;
  // The slot element itself carries the grid classes, so every card is a grid
  // cell without an intermediate wrapper.
  return Items ? <Items className={GRID_CLASS} /> : null;
}

function FeatureCardsEditor({ puck }: FeatureCardsComponentProps) {
  return <PuckSlot puck={puck} zone="items" className={GRID_CLASS} minEmptyHeight={120} />;
}

/**
 * Card grid of the Features Grid preset.
 *
 * Each card is a `FeatureCard` block whose title and description are inline Text
 * blocks, so all card copy is edited directly on the canvas. Cards are added,
 * reordered and removed from the block's inspector list; this block only owns
 * the grid and stays out of both palettes.
 */
export function FeatureCards({ puck, ...props }: FeatureCardsComponentProps) {
  if (!puck.isEditing) {
    return <FeatureCardsPublic {...props} />;
  }
  return <FeatureCardsEditor {...props} puck={puck} />;
}
