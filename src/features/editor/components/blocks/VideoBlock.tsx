import { useCallback, useRef, useState } from 'react';
import { Play } from 'lucide-react';
import { type PuckContext } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { MediaBlockPlaceholder } from '@/features/editor/components/blocks/MediaBlockPlaceholder';
import { VideoBlockToolbar } from '@/features/editor/components/blocks/VideoBlockToolbar';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useBlockDoubleClick } from '@/features/editor/hooks/useBlockDoubleClick';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import { useVideoScrollPlay } from '@/features/editor/hooks/useVideoScrollPlay';
import type { VideoAspectRatio, VideoAutoplay, VideoBlockProps } from '@/features/editor/types';
import {
  getVideoAspectRatioClass,
  resolveVideoAutoplay,
  resolveVideoSource,
} from '@/features/editor/utils/media-utils';
import { clampMinHeightPx } from '@/features/editor/utils/layout-utils';
import {
  isAspectRatioLocked,
  measureMediaFrameHeight,
  withoutMinHeight,
} from '@/features/editor/utils/resize-aspect-utils';
import { resolveMediaFileUrl, toDisplayMediaUrl } from '@/features/media/api/media-api';
import { useMediaPicker } from '@/features/media/hooks/useMediaPicker';
import type { WebsiteMediaItem } from '@/features/media/types';
import { cn } from '@/lib/utils';
import { resolveSurfaceStyle } from '@/features/editor/utils/style-utils';

type VideoBlockComponentProps = VideoBlockProps & {
  id: string;
  puck: PuckContext;
  /** Legacy prop from before the autoplay select; read-only migration input. */
  autoPlayOnScroll?: boolean;
};

type VideoPatch = {
  autoplay?: VideoAutoplay;
  loop?: boolean;
  muted?: boolean;
  showControls?: boolean;
  aspectRatio?: VideoAspectRatio;
  layout?: VideoBlockProps['layout'];
};

function resolveFrameHeight(layout: VideoBlockProps['layout'] | undefined): number {
  return clampMinHeightPx(layout?.minHeightPx);
}

function resolveFrameClass(aspectRatio: VideoAspectRatio, heightPx: number): string {
  return heightPx > 0 ? 'w-full' : getVideoAspectRatioClass(aspectRatio);
}

function resolveFrameStyle(heightPx: number) {
  return heightPx > 0 ? { height: `${String(heightPx)}px` } : undefined;
}

function withAutoplay(src: string): string {
  return `${src}${src.includes('?') ? '&' : '?'}autoplay=1`;
}

function VideoBlockPublic({
  videoUrl,
  posterUrl,
  autoplay,
  autoPlayOnScroll,
  loop,
  muted,
  showControls,
  aspectRatio,
  layout,
  ...surfaceProps
}: VideoBlockProps & { autoPlayOnScroll?: boolean }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const displayVideoUrl = toDisplayMediaUrl(videoUrl) || videoUrl;
  const displayPosterUrl = toDisplayMediaUrl(posterUrl);
  const resolvedSource = resolveVideoSource(displayVideoUrl);
  const resolvedAutoplay = resolveVideoAutoplay(autoplay, autoPlayOnScroll);
  const [posterDismissed, setPosterDismissed] = useState(false);
  // Embeds cannot show a poster themselves, so a click-to-play facade stands in.
  const showPoster = Boolean(displayPosterUrl) && resolvedAutoplay === 'off' && !posterDismissed;

  const { isMuted, setIsPlaying } = useVideoScrollPlay({
    containerRef,
    videoRef,
    iframeRef,
    videoKind: resolvedSource.kind,
    autoplay: resolvedAutoplay,
    initialMuted: muted,
    src: resolvedSource.src,
  });

  if (!resolvedSource.isValid) {
    return null;
  }

  const isLocked = isAspectRatioLocked('VideoUpload', { aspectRatio });
  const heightPx = isLocked ? 0 : resolveFrameHeight(layout);
  const surface = resolveSurfaceStyle(surfaceProps);

  return (
    <BlockLayout layout={isLocked ? withoutMinHeight(layout) : layout}>
      <div
        ref={containerRef}
        className={cn(
          'relative overflow-hidden border border-slate-200 bg-slate-950',
          resolveFrameClass(aspectRatio, heightPx)
        )}
        data-media-frame="true"
        style={{ ...resolveFrameStyle(heightPx), ...surface }}
      >
        {resolvedSource.kind === 'native' ? (
          <video
            ref={videoRef}
            src={resolvedSource.src}
            poster={displayPosterUrl || undefined}
            loop={loop}
            muted={isMuted}
            controls={showControls}
            playsInline
            preload="metadata"
            onPlay={() => {
              setIsPlaying(true);
            }}
            onPause={() => {
              setIsPlaying(false);
            }}
            className="h-full w-full object-cover"
          />
        ) : showPoster ? (
          <button
            type="button"
            aria-label="Play video"
            className="group absolute inset-0 h-full w-full cursor-pointer"
            onClick={() => {
              setPosterDismissed(true);
            }}
          >
            <img src={displayPosterUrl} alt="" className="h-full w-full object-cover" />
            <span className="absolute top-1/2 left-1/2 flex h-16 w-16 -translate-x-1/2 -translate-y-1/2 items-center justify-center rounded-full bg-white text-slate-900 shadow-lg transition-transform group-hover:scale-105">
              <Play className="ml-1 h-6 w-6 fill-current" />
            </span>
          </button>
        ) : (
          <iframe
            ref={iframeRef}
            src={posterDismissed ? withAutoplay(resolvedSource.src) : resolvedSource.src}
            title="Embedded video"
            className="h-full w-full border-0"
            allow="autoplay; fullscreen; picture-in-picture; encrypted-media"
            allowFullScreen
          />
        )}
      </div>
    </BlockLayout>
  );
}

function VideoBlockEditor({
  id,
  videoUrl,
  posterUrl,
  autoplay,
  autoPlayOnScroll,
  loop,
  muted,
  showControls,
  aspectRatio,
  layout,
  ...surfaceProps
}: Omit<VideoBlockComponentProps, 'puck'>) {
  const rootRef = useRef<HTMLDivElement>(null);
  const openMediaPicker = useMediaPicker();
  const updateProps = useBlockPropsUpdater(id);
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

  const displayVideoUrl = toDisplayMediaUrl(videoUrl) || videoUrl;
  const displayPosterUrl = toDisplayMediaUrl(posterUrl);
  const resolvedSource = resolveVideoSource(displayVideoUrl);
  const isLocked = isAspectRatioLocked('VideoUpload', { aspectRatio });
  const heightPx = isLocked ? 0 : resolveFrameHeight(layout);

  const applyPatch = useCallback(
    (patch: VideoPatch) => {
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

  const handleSelectVideo = useCallback(
    (item: WebsiteMediaItem) => {
      const resolvedUrl = resolveMediaFileUrl(item.file);
      if (!resolvedUrl) return;
      updateProps({ videoUrl: resolvedUrl });
    },
    [updateProps]
  );

  const handleChangeUrl = useCallback(
    (url: string) => {
      // An empty URL clears the video, matching the inspector's Clear button.
      updateProps({ videoUrl: url });
    },
    [updateProps]
  );

  const openPicker = useCallback(() => {
    selectBlock();
    openMediaPicker({
      selectedUrl: videoUrl,
      mediaType: 'video',
      onSelect: handleSelectVideo,
    });
  }, [handleSelectVideo, openMediaPicker, selectBlock, videoUrl]);

  useBlockDoubleClick(rootRef, () => {
    openToolbar();
    openPicker();
  });

  const heightClass = resolveFrameClass(aspectRatio, heightPx);
  const frameStyle = { ...resolveFrameStyle(heightPx), ...resolveSurfaceStyle(surfaceProps) };

  return (
    <BlockLayout layout={isLocked ? withoutMinHeight(layout) : layout}>
      <div ref={rootRef} className="relative">
        <div
          className={cn(
            'relative overflow-hidden border bg-slate-900',
            resolvedSource.isValid ? 'border-slate-200' : 'border-dashed border-slate-300',
            heightClass
          )}
          data-media-frame="true"
          style={frameStyle}
        >
          {displayPosterUrl ? (
            <img
              src={displayPosterUrl}
              alt=""
              className="h-full w-full object-cover opacity-90"
              draggable={false}
            />
          ) : null}

          {!displayPosterUrl && resolvedSource.isValid ? (
            // Real player frame so the pasted URL is visible immediately, but
            // inert: clicks, selection and drag still belong to the block.
            resolvedSource.kind === 'native' ? (
              <video
                src={resolvedSource.src}
                muted
                playsInline
                preload="metadata"
                aria-hidden="true"
                tabIndex={-1}
                draggable={false}
                className="pointer-events-none absolute inset-0 h-full w-full object-cover"
              />
            ) : (
              <iframe
                src={resolvedSource.src}
                title="Embedded video preview"
                aria-hidden="true"
                tabIndex={-1}
                className="pointer-events-none absolute inset-0 h-full w-full border-0"
              />
            )
          ) : null}

          {!resolvedSource.isValid && !displayPosterUrl ? (
            <MediaBlockPlaceholder
              label="VIDEO"
              mediaNoun="video"
              className="absolute inset-0 min-h-0 border-0"
            />
          ) : null}

          {!resolvedSource.isValid && displayPosterUrl ? (
            <div className="absolute bottom-2 left-2 rounded bg-black/70 px-2 py-1 text-[11px] font-medium text-white">
              No video selected
            </div>
          ) : null}
        </div>

        <FloatingBlockToolbar
          anchorRef={rootRef}
          open={isToolbarOpen}
          onClose={closeToolbar}
          ariaLabel="Video settings"
          label="Video Box"
          componentId={id}
          onDuplicate={canDuplicate ? duplicateBlock : undefined}
          onDelete={canDelete ? deleteBlock : undefined}
        >
          <VideoBlockToolbar
            videoUrl={videoUrl}
            autoplay={resolveVideoAutoplay(autoplay, autoPlayOnScroll)}
            loop={loop}
            muted={muted}
            showControls={showControls}
            aspectRatio={aspectRatio}
            onChangeVideo={openPicker}
            onChangeUrl={handleChangeUrl}
            onChange={applyPatch}
          />
        </FloatingBlockToolbar>
      </div>
    </BlockLayout>
  );
}

/**
 * Video block: renders the configured video on the public site and in preview.
 * In the editor it stays static (poster or placeholder), shows its settings
 * toolbar when selected, and opens the media picker on double-click.
 */
export function VideoBlock({ puck, ...props }: VideoBlockComponentProps) {
  if (!puck.isEditing) {
    return <VideoBlockPublic {...props} />;
  }

  return <VideoBlockEditor {...props} />;
}
