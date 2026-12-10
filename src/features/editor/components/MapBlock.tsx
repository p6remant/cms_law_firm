import { useCallback, useRef, useState } from 'react';
import { MapPin } from 'lucide-react';
import { type PuckContext } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import {
  MapBlockToolbar,
  type MapBlockToolbarPatch,
} from '@/features/editor/components/blocks/MapBlockToolbar';
import { getMapContainerClass } from '@/features/editor/config/field-options';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useBlockDoubleClick } from '@/features/editor/hooks/useBlockDoubleClick';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { MapAspectRatio, MapProps } from '@/features/editor/types';
import { clampMinHeightPx } from '@/features/editor/utils/layout-utils';
import {
  isAspectRatioLocked,
  measureMediaFrameHeight,
  withoutMinHeight,
} from '@/features/editor/utils/resize-aspect-utils';
import { resolveMapEmbedUrl } from '@/features/editor/utils/map-location';
import { resolveSurfaceStyle } from '@/features/editor/utils/style-utils';
import { cn } from '@/lib/utils';

type MapBlockComponentProps = MapProps & {
  id: string;
  puck: PuckContext;
};

function resolveFrameHeight(layout: MapProps['layout'] | undefined): number {
  return clampMinHeightPx(layout?.minHeightPx);
}

function resolveMapFrameClass(aspectRatio: MapAspectRatio, heightPx: number): string {
  return heightPx > 0 ? 'w-full' : getMapContainerClass(aspectRatio);
}

function resolveMapFrameStyle(heightPx: number) {
  return heightPx > 0 ? { height: `${String(heightPx)}px` } : undefined;
}

function MapBlockPublic({
  locationMode,
  latitude,
  longitude,
  googleMapsUrl,
  zoom,
  aspectRatio,
  layout,
  ...surfaceProps
}: MapProps) {
  const embedResult = resolveMapEmbedUrl({
    locationMode,
    latitude,
    longitude,
    googleMapsUrl,
    zoom,
  });

  if (!embedResult.isValid || !embedResult.embedUrl) {
    return null;
  }

  const isLocked = isAspectRatioLocked('Map', { aspectRatio });
  const heightPx = isLocked ? 0 : resolveFrameHeight(layout);
  const surface = resolveSurfaceStyle(surfaceProps);

  return (
    <BlockLayout layout={isLocked ? withoutMinHeight(layout) : layout}>
      <div
        className={cn(
          'relative overflow-hidden border border-slate-200 bg-slate-100',
          resolveMapFrameClass(aspectRatio, heightPx)
        )}
        data-media-frame="true"
        style={{ ...resolveMapFrameStyle(heightPx), ...surface }}
      >
        <iframe
          src={embedResult.embedUrl}
          title="Location map"
          className="h-full w-full border-0"
          loading="lazy"
          referrerPolicy="no-referrer-when-downgrade"
          allowFullScreen
        />
      </div>
    </BlockLayout>
  );
}

function MapBlockEditor({
  id,
  locationMode,
  latitude,
  longitude,
  googleMapsUrl,
  zoom,
  aspectRatio,
  layout,
  ...surfaceProps
}: Omit<MapBlockComponentProps, 'puck'>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  // Controls show as soon as the block is selected; double-click is a shortcut.
  const { isToolbarOpen, closeToolbar, openToolbar, selectBlock } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const [isLocationOpen, setIsLocationOpen] = useState(false);
  const [wasToolbarOpen, setWasToolbarOpen] = useState(isToolbarOpen);

  const activateBlock = useCallback(() => {
    selectBlock();
    openToolbar();
  }, [openToolbar, selectBlock]);

  // Clicking the block keeps it selected (and its toolbar open) instead of
  // letting Puck toggle the selection off on a repeat click.
  useBlockClickSelection({ rootRef, onActivate: activateBlock });

  // The location editor is a shortcut detail, not something to pop open every
  // time the map is selected, so it closes whenever the toolbar goes away.
  // Adjusting during render avoids an extra paint with a stale open panel.
  if (wasToolbarOpen !== isToolbarOpen) {
    setWasToolbarOpen(isToolbarOpen);
    if (!isToolbarOpen) {
      setIsLocationOpen(false);
    }
  }

  const embedResult = resolveMapEmbedUrl({
    locationMode,
    latitude,
    longitude,
    googleMapsUrl,
    zoom,
  });

  const isLocked = isAspectRatioLocked('Map', { aspectRatio });
  const heightPx = isLocked ? 0 : resolveFrameHeight(layout);
  const surface = resolveSurfaceStyle(surfaceProps);

  const applyPatch = useCallback(
    (patch: MapBlockToolbarPatch) => {
      if (patch.aspectRatio) {
        // A new aspect preset overrides a dragged height, so one control wins.
        // Free form starts from the height currently on screen.
        const measuredHeight =
          patch.aspectRatio === 'auto' ? measureMediaFrameHeight(rootRef.current) : 0;
        updateProps({
          ...patch,
          layout: {
            ...layout,
            minHeightPx: measuredHeight > 0 ? measuredHeight : undefined,
          },
        });
        return;
      }
      updateProps({ ...patch });
    },
    [layout, updateProps]
  );

  useBlockDoubleClick(rootRef, () => {
    openToolbar();
    setIsLocationOpen(true);
  });

  return (
    <BlockLayout layout={isLocked ? withoutMinHeight(layout) : layout}>
      <div ref={rootRef} className="relative">
        <div
          className={cn(
            'relative overflow-hidden border bg-slate-100',
            embedResult.isValid ? 'border-slate-200' : 'border-dashed border-slate-300',
            resolveMapFrameClass(aspectRatio, heightPx)
          )}
          data-media-frame="true"
          style={{ ...resolveMapFrameStyle(heightPx), ...surface }}
        >
          {embedResult.isValid && embedResult.embedUrl ? (
            <iframe
              src={embedResult.embedUrl}
              title="Location map"
              className="pointer-events-none h-full w-full border-0"
              loading="lazy"
              referrerPolicy="no-referrer-when-downgrade"
              tabIndex={-1}
              aria-hidden="true"
            />
          ) : (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 p-6 text-center text-slate-500">
              <MapPin aria-hidden="true" className="h-8 w-8" />
              <p className="text-sm font-semibold">Set a location</p>
              <p className="max-w-xs text-xs text-slate-400">
                Double-click the map to enter coordinates or paste a Google Maps link.
              </p>
            </div>
          )}
        </div>

        <FloatingBlockToolbar
          anchorRef={rootRef}
          open={isToolbarOpen}
          onClose={closeToolbar}
          ariaLabel="Map settings"
          label="Map"
          componentId={id}
          onDuplicate={canDuplicate ? duplicateBlock : undefined}
          onDelete={canDelete ? deleteBlock : undefined}
        >
          <MapBlockToolbar
            locationMode={locationMode}
            latitude={latitude}
            longitude={longitude}
            googleMapsUrl={googleMapsUrl}
            zoom={zoom}
            aspectRatio={aspectRatio}
            isLocationOpen={isLocationOpen}
            onLocationOpenChange={setIsLocationOpen}
            onChange={applyPatch}
          />
        </FloatingBlockToolbar>
      </div>
    </BlockLayout>
  );
}

/**
 * Map block: pure map embed with no heading, address, or directions chrome.
 * Selecting it shows the location, zoom, and aspect controls; double-clicking
 * opens the location editor directly.
 */
export function MapBlock({ puck, ...props }: MapBlockComponentProps) {
  if (!puck.isEditing) {
    return <MapBlockPublic {...props} />;
  }

  return <MapBlockEditor {...props} />;
}
