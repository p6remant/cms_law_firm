import type { useGetPuck } from '@puckeditor/core';
import type { MediaDragPayload } from '@/features/media/drag';

/**
 * Placement math for the media drop layer.
 *
 * The drop index follows the pointer inside the nearest slot: a vertical stack
 * compares Y, a single-row flex compares X, and wrapped rows / grids compare the
 * row first and then X within that row.
 */

export type DropAxis = 'horizontal' | 'vertical' | 'grid';

export type DropRect = {
  top: number;
  bottom: number;
  left: number;
  right: number;
};

export type DropLayoutStyle = {
  display: string;
  flexDirection: string;
  flexWrap: string;
};

/** Direction a slot lays its children out in, from its computed style. */
export function resolveDropAxis(style: DropLayoutStyle): DropAxis {
  if (style.display.includes('grid')) {
    return 'grid';
  }

  if (style.display.includes('flex')) {
    if (!style.flexDirection.startsWith('row')) {
      return 'vertical';
    }

    // A wrapping row flows like a grid, so X alone is not enough.
    return style.flexWrap === 'nowrap' ? 'horizontal' : 'grid';
  }

  return 'vertical';
}

/**
 * Insertion index for a pointer over `children`, in slot order. Returns
 * `children.length` when the pointer sits past the last child.
 */
export function resolveDropIndex(params: {
  axis: DropAxis;
  pointer: { x: number; y: number };
  children: readonly DropRect[];
}): number {
  const { axis, pointer, children } = params;
  const count = children.length;
  if (count === 0) {
    return 0;
  }

  const midX = (rect: DropRect) => (rect.left + rect.right) / 2;
  const midY = (rect: DropRect) => (rect.top + rect.bottom) / 2;

  if (axis === 'horizontal') {
    for (let index = 0; index < count; index += 1) {
      const rect = children[index];
      if (rect && pointer.x < midX(rect)) {
        return index;
      }
    }
    return count;
  }

  if (axis === 'grid') {
    for (let index = 0; index < count; index += 1) {
      const rect = children[index];
      if (!rect) {
        continue;
      }

      // Above this row entirely, or inside the row and left of its centre.
      if (pointer.y < rect.top) {
        return index;
      }
      if (pointer.y <= rect.bottom && pointer.x < midX(rect)) {
        return index;
      }
    }
    return count;
  }

  for (let index = 0; index < count; index += 1) {
    const rect = children[index];
    if (rect && pointer.y < midY(rect)) {
      return index;
    }
  }
  return count;
}

const MEDIA_COMPONENT = {
  image: 'ImageBoxBlock',
  video: 'VideoUpload',
} as const;

export function insertMediaBlock(
  getPuck: ReturnType<typeof useGetPuck>,
  payload: MediaDragPayload,
  zone: string,
  index: number
): void {
  const puck = getPuck();
  const componentType = MEDIA_COMPONENT[payload.kind];
  const defaults = (puck.config.components[componentType]?.defaultProps ?? {}) as Record<
    string,
    unknown
  >;
  const id = `${componentType}-${globalThis.crypto.randomUUID().slice(0, 8)}`;
  const mediaProps =
    payload.kind === 'video'
      ? { videoUrl: payload.url }
      : { imageUrl: payload.url, alt: payload.name };

  // Puck's insert uses `defaultProps` only, so the media is applied by replacing
  // the node we just created with the same id in the same history entry.
  // Passing `ui.itemSelector` on `replace` selects the new block (opening its
  // toolbar) in the same update, avoiding a separate trailing `setUi` dispatch.
  puck.dispatch({
    type: 'insert',
    componentType,
    destinationZone: zone,
    destinationIndex: index,
    id,
  });
  puck.dispatch({
    type: 'replace',
    destinationZone: zone,
    destinationIndex: index,
    data: { type: componentType, props: { ...defaults, ...mediaProps, id } },
    ui: { itemSelector: { zone, index } },
    recordHistory: false,
  });
}
