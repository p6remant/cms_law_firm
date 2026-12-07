import { useCallback, useEffect, useRef } from 'react';
import { Pencil } from 'lucide-react';
import { type PuckContext, useGetPuck } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import type { ImageBoxBlockProps } from '@/features/editor/types';
import {
  getListeningDocuments,
  isEventInsideRoot,
  resolveDblClickTarget,
  shouldActivateInlineEditOnEvent,
  type ElementLike,
} from '@/features/editor/utils/inline-text-utils';
import { resolveMediaFileUrl } from '@/features/media/api/media-api';
import { useMediaPicker } from '@/features/media/hooks/useMediaPicker';
import type { WebsiteMediaItem } from '@/features/media/types';
import { cn } from '@/lib/utils';

type ImageBoxBlockComponentProps = ImageBoxBlockProps & {
  id: string;
  puck: PuckContext;
};

function resolveEventElement(target: unknown): ElementLike | null {
  if (!target || typeof target !== 'object') return null;

  const candidate = target as ElementLike;
  if (typeof candidate.closest === 'function') {
    return candidate;
  }

  const parentElement = (target as { parentElement?: ElementLike | null }).parentElement;
  return parentElement && typeof parentElement.closest === 'function' ? parentElement : null;
}

/**
 * Empty-state placeholder shown in the editor until an image is chosen: a
 * neutral background with an uppercase IMAGE label. The public site never
 * renders this component.
 */
export function ImageBoxPlaceholder() {
  return (
    <div
      title="Double-click to choose an image"
      aria-label="Image placeholder. Double-click to choose an image."
      className="flex min-h-[220px] w-full flex-1 items-center justify-center border border-dashed border-slate-300 bg-slate-100 p-8 text-center"
    >
      <span className="text-sm font-semibold tracking-[0.25em] text-slate-400 uppercase select-none">
        IMAGE
      </span>
    </div>
  );
}

function ImageBoxPublic({ imageUrl, alt }: ImageBoxBlockProps) {
  return (
    <figure className="overflow-hidden rounded-lg border border-slate-200">
      {imageUrl ? <img src={imageUrl} alt={alt} className="h-auto w-full object-cover" /> : null}
    </figure>
  );
}

function ImageBoxEditor({ id, imageUrl, alt, layout }: Omit<ImageBoxBlockComponentProps, 'puck'>) {
  const getPuck = useGetPuck();
  const openMediaPicker = useMediaPicker();
  const rootRef = useRef<HTMLDivElement>(null);

  const hasResizedHeight = typeof layout.minHeightPx === 'number' && layout.minHeightPx > 0;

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
    const livePuck = getPuck();
    const liveSelector = livePuck.getSelectorForId(id);
    if (liveSelector) {
      const currentSelector = livePuck.appState.ui.itemSelector;
      const isAlreadySelected =
        currentSelector?.index === liveSelector.index && currentSelector.zone === liveSelector.zone;
      if (!isAlreadySelected) {
        livePuck.dispatch({
          type: 'setUi',
          ui: { itemSelector: liveSelector },
          recordHistory: false,
        });
      }
    }
    // Rendered by <MediaPickerProvider> at the app level so the dialog sits
    // above the editor shell instead of inside Puck's canvas iframe.
    openMediaPicker({
      selectedUrl: imageUrl,
      onSelect: handleSelectImage,
    });
  }, [getPuck, handleSelectImage, id, imageUrl, openMediaPicker]);

  // Enter image selection on double-click. Delegated on the document so the
  // handler survives Puck re-creating the DraggableComponent wrapper.
  useEffect(() => {
    const listeningDocs = getListeningDocuments(rootRef.current);
    if (listeningDocs.length === 0) return;

    const handleDblClick = (event: Event) => {
      if (!shouldActivateInlineEditOnEvent(event)) return;

      const liveRoot = rootRef.current;
      if (!liveRoot) return;

      const ourWrapper = resolveDblClickTarget(liveRoot);
      const eventElement = resolveEventElement(event.target);
      const eventWrapper = eventElement ? resolveDblClickTarget(eventElement) : null;

      // Only the innermost block should claim the double-click so nested blocks
      // inside a slot stay independent.
      const isOurWrapper = ourWrapper !== liveRoot && eventWrapper === ourWrapper;
      const targetNode = event.target as Node | null;
      const isInsideRoot = Boolean(targetNode && isEventInsideRoot(targetNode, liveRoot));

      if (!isInsideRoot && !isOurWrapper) return;

      event.stopPropagation();
      openPicker();
    };

    for (const doc of listeningDocs) {
      doc.addEventListener('dblclick', handleDblClick, true);
    }

    return () => {
      for (const doc of listeningDocs) {
        doc.removeEventListener('dblclick', handleDblClick, true);
      }
    };
  }, [openPicker]);

  return (
    <BlockLayout layout={layout} className="flex flex-col">
      <div ref={rootRef} className="relative flex w-full flex-1 flex-col">
        {imageUrl ? (
          <figure
            className={cn(
              'group flex flex-col overflow-hidden rounded-lg border border-slate-200',
              hasResizedHeight && 'flex-1'
            )}
          >
            <div
              className={cn(
                'relative overflow-hidden bg-slate-100',
                hasResizedHeight && 'min-h-0 flex-1'
              )}
            >
              <img
                src={imageUrl}
                alt={alt}
                className={cn('w-full object-cover', hasResizedHeight ? 'h-full' : 'h-auto')}
              />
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
          <ImageBoxPlaceholder />
        )}
      </div>
    </BlockLayout>
  );
}

/**
 * Image Box block: shows an IMAGE placeholder in the editor until a media image
 * is picked, opens a library/upload picker on double-click, and keeps the
 * existing resizable layout behavior.
 */
export function ImageBoxBlock({ puck, ...props }: ImageBoxBlockComponentProps) {
  if (!puck.isEditing) {
    return <ImageBoxPublic {...props} />;
  }

  return <ImageBoxEditor {...props} />;
}
