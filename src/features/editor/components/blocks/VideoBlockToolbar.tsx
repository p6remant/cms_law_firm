import { Pencil, Repeat2, SlidersHorizontal, Volume2, VolumeX } from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { MediaUrlField } from '@/features/editor/components/blocks/MediaUrlField';
import {
  VIDEO_ASPECT_RATIO_OPTIONS,
  VIDEO_AUTOPLAY_OPTIONS,
} from '@/features/editor/config/field-options';
import type { VideoAspectRatio, VideoAutoplay } from '@/features/editor/types';
import { resolveVideoUrlInput } from '@/features/editor/utils/media-utils';
import { cn } from '@/lib/utils';

export type VideoBlockToolbarProps = {
  /** Current video URL, so the field starts from the stored value. */
  videoUrl?: string;
  autoplay: VideoAutoplay;
  loop: boolean;
  muted: boolean;
  showControls: boolean;
  aspectRatio: VideoAspectRatio;
  onChangeVideo: () => void;
  /** Stores a pasted URL; an empty string clears the video. */
  onChangeUrl: (url: string) => void;
  onChange: (patch: {
    autoplay?: VideoAutoplay;
    loop?: boolean;
    muted?: boolean;
    showControls?: boolean;
    aspectRatio?: VideoAspectRatio;
  }) => void;
};

/**
 * Editor toolbar for the Video block. It only configures playback: the editor
 * canvas never plays the video so the page stays static while editing. The URL
 * field is the fast path for a link; the picker is still there for uploads.
 */
export function VideoBlockToolbar({
  videoUrl,
  autoplay,
  loop,
  muted,
  showControls,
  aspectRatio,
  onChangeVideo,
  onChangeUrl,
  onChange,
}: VideoBlockToolbarProps) {
  return (
    <>
      <button type="button" onClick={onChangeVideo} className={FLOATING_TOOLBAR_BUTTON_CLASS}>
        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
        Change video
      </button>

      <MediaUrlField
        label="Video URL"
        value={videoUrl}
        placeholder="Paste video URL…"
        validate={resolveVideoUrlInput}
        onCommit={onChangeUrl}
      />

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Autoplay</span>
        <select
          aria-label="Autoplay"
          value={autoplay}
          onChange={(event) => {
            onChange({ autoplay: event.target.value as VideoAutoplay });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {VIDEO_AUTOPLAY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Aspect</span>
        <select
          aria-label="Aspect ratio"
          value={aspectRatio}
          onChange={(event) => {
            onChange({ aspectRatio: event.target.value as VideoAspectRatio });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {VIDEO_ASPECT_RATIO_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <button
        type="button"
        aria-label="Loop video"
        aria-pressed={loop}
        title="Loop"
        onClick={() => {
          onChange({ loop: !loop });
        }}
        className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, loop && FLOATING_TOOLBAR_ACTIVE_CLASS)}
      >
        <Repeat2 aria-hidden="true" className="h-4 w-4" />
        Loop
      </button>

      <button
        type="button"
        aria-label={muted ? 'Video muted' : 'Video sound on'}
        aria-pressed={muted}
        title={muted ? 'Muted' : 'Sound on'}
        onClick={() => {
          onChange({ muted: !muted });
        }}
        className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, muted && FLOATING_TOOLBAR_ACTIVE_CLASS)}
      >
        {muted ? (
          <VolumeX aria-hidden="true" className="h-4 w-4" />
        ) : (
          <Volume2 aria-hidden="true" className="h-4 w-4" />
        )}
        {muted ? 'Muted' : 'Sound'}
      </button>

      <button
        type="button"
        aria-label="Show player controls"
        aria-pressed={showControls}
        title="Player controls"
        onClick={() => {
          onChange({ showControls: !showControls });
        }}
        className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, showControls && FLOATING_TOOLBAR_ACTIVE_CLASS)}
      >
        <SlidersHorizontal aria-hidden="true" className="h-4 w-4" />
        Controls
      </button>
    </>
  );
}
