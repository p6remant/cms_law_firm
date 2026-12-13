import { memo } from 'react';
import type { BackgroundLayerProps } from '@/features/editor/types';
import { resolveBackgroundLayers } from '@/features/editor/utils/style-utils';
import { toDisplayMediaUrl } from '@/features/media/api/media-api';

const LAYER_CLASS = 'pointer-events-none absolute inset-0 rounded-[inherit]';

/**
 * Background image and overlay painted under a container's content. The parent
 * must be positioned and its content must sit in a positioned element after
 * these layers so it paints on top.
 *
 * Memoized: Template A mounts hundreds of Section/Column wrappers that call this
 * with empty layer props; skipping re-renders when parents update unrelated fields
 * avoids repeated style resolution across the tree.
 */
export const BackgroundLayers = memo(function BackgroundLayers(props: BackgroundLayerProps) {
  const { image, overlay } = resolveBackgroundLayers({
    ...props,
    backgroundImage: toDisplayMediaUrl(props.backgroundImage),
  });
  if (!image && !overlay) return null;

  return (
    <>
      {image ? (
        <div aria-hidden="true" className={`${LAYER_CLASS} bg-cover bg-no-repeat`} style={image} />
      ) : null}
      {overlay ? <div aria-hidden="true" className={LAYER_CLASS} style={overlay} /> : null}
    </>
  );
});
