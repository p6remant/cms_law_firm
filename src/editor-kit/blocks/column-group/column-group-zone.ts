/**
 * Slot lookup for a Column collection.
 *
 * Puck's public `appState` is only `{ data, ui }` — `makeStatePublic` strips the
 * derived `indexes`, which is where zone content ids live. Asking
 * `appState.indexes.zones[...]` therefore always returns nothing, so every
 * collection action silently ran against zero children.
 *
 * The stored `data` tree still holds slot content as plain arrays on
 * `props[slotName]`, so the ids are read from there instead.
 */

type SlotNode = {
  props?: Record<string, unknown>;
};

function isSlotNode(value: unknown): value is SlotNode {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    return false;
  }

  const props = (value as SlotNode).props;
  return typeof props === 'object';
}

/** Deep-searches the content tree for the node with the given id. */
export function findNodeById(content: unknown, nodeId: string): SlotNode | null {
  if (!Array.isArray(content)) {
    return null;
  }

  for (const entry of content) {
    if (!isSlotNode(entry)) {
      continue;
    }

    const props = entry.props ?? {};
    if (props.id === nodeId) {
      return entry;
    }

    for (const value of Object.values(props)) {
      if (!Array.isArray(value)) {
        continue;
      }

      const found = findNodeById(value, nodeId);
      if (found) {
        return found;
      }
    }
  }

  return null;
}

/**
 * Ids of the children in `nodeId`'s `slotName` slot. Plain data arrays such as
 * Nav Links items are not nodes and are skipped.
 */
export function findSlotIds(data: unknown, nodeId: string, slotName: string): string[] {
  const page = data as { content?: unknown } | null | undefined;
  const node = findNodeById(page?.content, nodeId);
  const slot = node?.props?.[slotName];

  if (!Array.isArray(slot)) {
    return [];
  }

  const ids: string[] = [];
  for (const child of slot) {
    if (!isSlotNode(child)) {
      continue;
    }

    const id = child.props?.id;
    if (typeof id === 'string' && id.length > 0) {
      ids.push(id);
    }
  }

  return ids;
}
