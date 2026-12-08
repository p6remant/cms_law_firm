/**
 * Structural subset of Puck's `ItemSelector` used for selection comparisons.
 * Duck-typed so the editor utilities stay independent of Puck internals.
 */
export type ItemSelectorLike =
  | {
      index?: number;
      zone?: string | null;
    }
  | null
  | undefined;

/**
 * Returns true when two selectors point at the same node. Puck stores the
 * selected block as `{ zone, index }`, so matching on both keeps sibling blocks
 * in the same zone distinct while ignoring object identity.
 */
export function isSameItemSelector(current: ItemSelectorLike, target: ItemSelectorLike): boolean {
  if (!current || !target) {
    return false;
  }

  if (current.index !== target.index) {
    return false;
  }

  return (current.zone ?? null) === (target.zone ?? null);
}
