import { useCallback, useRef } from 'react';
import { Pencil } from 'lucide-react';
import { type PuckContext, useGetPuck } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { ImageBoxBlockToolbar } from '@/features/editor/components/blocks/ImageBoxBlockToolbar';
import { MediaBlockPlaceholder } from '@/features/editor/components/blocks/MediaBlockPlaceholder';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useBlockDoubleClick } from '@/features/editor/hooks/useBlockDoubleClick';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { ImageAspectRatio, ImageBoxBlockProps } from '@/features/editor/types';
import { getImageAspectRatioClass } from '@/features/editor/utils/media-utils';
import {
  isAspectRatioLocked,
  measureMediaFrameHeight,
  withoutMinHeight,
} from '@/features/editor/utils/resize-aspect-utils';
import { resolveMediaFileUrl, toDisplayMediaUrl } from '@/features/media/api/media-api';
import { useMediaPicker } from '@/features/media/hooks/useMediaPicker';
import type { WebsiteMediaItem } from '@/features/media/types';
import { cn } from '@/lib/utils';
import { clampPercent, resolveSurfaceStyle } from '@/features/editor/utils/style-utils';
import { BackgroundLayers } from '@/features/editor/components/BackgroundLayers';

type ImageBoxBlockComponentProps = ImageBoxBlockProps & {
  id: string;
  puck: PuckContext;
};

type ImageBoxPatch = {
  aspectRatio?: ImageAspectRatio;
};

/**
 * Empty-state placeholder shown in the editor until an image is chosen. Shared
 * with the Video Box so both media blocks look identical when empty. The public
 * site never renders this component.
 */
export function ImageBoxPlaceholder({ className }: { className?: string } = {}) {
  return <MediaBlockPlaceholder label="IMAGE" mediaNoun="image" className={className} />;
}

/** Image opacity plus the overlay painted over it. */
function resolveImageTint({
  imageOpacity,
  overlayColor,
  overlayOpacity,
}: Pick<ImageBoxBlockProps, 'imageOpacity' | 'overlayColor' | 'overlayOpacity'>) {
  const opacity = clampPercent(imageOpacity, 100);
  return {
    imageStyle: opacity < 100 ? { opacity: opacity / 100 } : undefined,
    overlay: <BackgroundLayers overlayColor={overlayColor} overlayOpacity={overlayOpacity} />,
  };
}

function ImageBoxPublic({
  imageUrl,
  alt,
  aspectRatio,
  imageOpacity,
  overlayColor,
  overlayOpacity,
  ...surfaceProps
}: ImageBoxBlockProps) {
  const isLocked = isAspectRatioLocked('ImageBoxBlock', { aspectRatio });
  const { imageStyle, overlay } = resolveImageTint({ imageOpacity, overlayColor, overlayOpacity });
  const src = toDisplayMediaUrl(imageUrl);

  return (
    <figure
      className="relative overflow-hidden rounded-lg border border-slate-200"
      style={resolveSurfaceStyle(surfaceProps)}
    >
      {src ? (
        <img
          src={src}
          alt={alt}
          className={cn('w-full object-cover', isLocked && getImageAspectRatioClass(aspectRatio))}
          style={imageStyle}
        />
      ) : null}
      {overlay}
    </figure>
  );
}

function ImageBoxEditor({
  id,
  imageUrl,
  alt,
  aspectRatio,
  layout,
  imageOpacity,
  overlayColor,
  overlayOpacity,
  ...surfaceProps
}: Omit<ImageBoxBlockComponentProps, 'puck'>) {
  const { imageStyle, overlay } = resolveImageTint({ imageOpacity, overlayColor, overlayOpacity });
  const getPuck = useGetPuck();
  const openMediaPicker = useMediaPicker();
  const updateProps = useBlockPropsUpdater(id);
  const rootRef = useRef<HTMLDivElement>(null);
  // Controls show as soon as the block is selected; double-click is a shortcut.
  const { isToolbarOpen, closeToolbar, openToolbar, selectBlock } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);

  const activateBlock = useCallback(() => {
    selectBlock();
    openToolbar();
  }, [openToolbar, selectBlock]);

  // Clicking the block keeps it selected (and its toolbar open) instead of
  // letting Puck toggle the selection off on a repeat click.
  useBlockClickSelection({ rootRef, onActivate: activateBlock });

  const isLocked = isAspectRatioLocked('ImageBoxBlock', { aspectRatio });
  const resolvedAspectRatio = aspectRatio ?? 'auto';
  // The locked ratio owns the frame height, so a stored height must not add space.
  const effectiveLayout = isLocked ? withoutMinHeight(layout) : layout;
  const hasResizedHeight =
    !isLocked && typeof layout.minHeightPx === 'number' && layout.minHeightPx > 0;
  const aspectClass = getImageAspectRatioClass(resolvedAspectRatio);
  const surface = resolveSurfaceStyle(surfaceProps);

  const applyPatch = useCallback(
    (patch: ImageBoxPatch) => {
      if (!patch.aspectRatio) {
        updateProps({ ...patch });
        return;
      }

      // Switching back to free form starts from the height currently on screen
      // instead of the placeholder default.
      const measuredHeight =
        patch.aspectRatio === 'auto' ? measureMediaFrameHeight(rootRef.current) : 0;

      updateProps({
        ...patch,
        layout: {
          ...layout,
          minHeightPx: measuredHeight > 0 ? measuredHeight : undefined,
        },
      });
    },
    [layout, updateProps]
  );

  const handleChangeUrl = useCallback(
    (url: string) => {
      // An empty URL clears the image, matching the inspector's Clear button.
      updateProps({ imageUrl: url });
    },
    [updateProps]
  );

  const handleSelectImage = useCallback(
    (item: WebsiteMediaItem) => {
      const resolvedUrl = resolveMediaFileUrl(item.file);
      if (!resolvedUrl) return;

      const livePuck = getPuck();
      const liveSelector = livePuck.getSelectorForId(id);
      const liveItem = liveSelector ? livePuck.getItemById(id) : undefined;
      if (!liveSelector || !liveItem) return;

      const liveProps = liveItem.props as Record<string, unknown>;
      const existingAlt = typeof liveProps.alt === 'string' ? liveProps.alt.trim() : '';

      livePuck.dispatch({
        type: 'replace',
        destinationIndex: liveSelector.index,
        destinationZone: liveSelector.zone,
        data: {
          ...liveItem,
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          props: {
            ...liveItem.props,
            imageUrl: resolvedUrl,
            alt: existingAlt || item.name,
          },
        },
        recordHistory: true,
      });
    },
    [getPuck, id]
  );

  const openPicker = useCallback(() => {
    selectBlock();
    // Rendered by <MediaPickerProvider> at the app level so the dialog sits
    // above the editor shell instead of inside Puck's canvas iframe.
    openMediaPicker({
      selectedUrl: imageUrl,
      onSelect: handleSelectImage,
    });
  }, [handleSelectImage, imageUrl, openMediaPicker, selectBlock]);

  // Double-click keeps the picker shortcut; the toolbar already follows selection.
  useBlockDoubleClick(rootRef, () => {
    openToolbar();
    openPicker();
  });

  return (
    <BlockLayout layout={effectiveLayout} className="flex flex-col">
      <div ref={rootRef} className="relative flex w-full flex-1 flex-col">
        {toDisplayMediaUrl(imageUrl) ? (
          <figure
            className={cn(
              'group flex flex-col overflow-hidden rounded-lg border border-slate-200',
              hasResizedHeight && 'flex-1'
            )}
            style={surface}
          >
            <div
              className={cn(
                'relative overflow-hidden bg-slate-100',
                isLocked ? aspectClass : hasResizedHeight && 'min-h-0 flex-1'
              )}
              data-media-frame={isLocked ? 'true' : undefined}
            >
              <img
                src={toDisplayMediaUrl(imageUrl)}
                alt={alt}
                className={cn('w-full object-cover', (isLocked || hasResizedHeight) && 'h-full')}
                style={imageStyle}
              />
              {overlay}
              <button
                type="button"
                onClick={openPicker}
                className="absolute top-3 right-3 inline-flex items-center gap-1.5 rounded-md border border-white/20 bg-black/70 px-2.5 py-1.5 text-xs font-medium text-white opacity-0 transition-opacity group-hover:opacity-100 focus-visible:opacity-100 hover:bg-black/85"
              >
                <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
                Change image
              </button>
            </div>
          </figure>
        ) : (
          <div
            className={cn('relative flex flex-col', isLocked ? aspectClass : 'flex-1')}
            data-media-frame={isLocked ? 'true' : undefined}
          >
            <ImageBoxPlaceholder className={isLocked ? 'absolute inset-0 min-h-0' : undefined} />
          </div>
        )}

        <FloatingBlockToolbar
          anchorRef={rootRef}
          open={isToolbarOpen}
          onClose={closeToolbar}
          ariaLabel="Image settings"
          label="Image Box"
          componentId={id}
          onDuplicate={canDuplicate ? duplicateBlock : undefined}
          onDelete={canDelete ? deleteBlock : undefined}
        >
          <ImageBoxBlockToolbar
            imageUrl={imageUrl}
            aspectRatio={resolvedAspectRatio}
            onChangeImage={openPicker}
            onChangeUrl={handleChangeUrl}
            onChange={applyPatch}
          />
        </FloatingBlockToolbar>
      </div>
    </BlockLayout>
  );
}

/**
 * Image Box block: shows an IMAGE placeholder in the editor until a media image
 * is picked, shows its settings toolbar while selected, opens the picker on
 * double-click, and lets the frame follow either a free-form size or a locked
 * aspect ratio.
 */
export function ImageBoxBlock({ puck, ...props }: ImageBoxBlockComponentProps) {
  if (!puck.isEditing) {
    return <ImageBoxPublic {...props} />;
  }

  return <ImageBoxEditor {...props} />;
}
