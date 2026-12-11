import { Pencil } from 'lucide-react';
import {
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { MediaUrlField } from '@/features/editor/components/blocks/MediaUrlField';
import { IMAGE_BOX_ASPECT_RATIO_OPTIONS } from '@/features/editor/config/field-options';
import type { ImageAspectRatio } from '@/features/editor/types';
import { resolveImageUrlInput } from '@/features/editor/utils/media-utils';

export type ImageBoxBlockToolbarProps = {
  /** Current image URL, so the field starts from the stored value. */
  imageUrl?: string;
  aspectRatio: ImageAspectRatio;
  onChangeImage: () => void;
  /** Stores a pasted URL; an empty string clears the image. */
  onChangeUrl: (url: string) => void;
  onChange: (patch: { aspectRatio?: ImageAspectRatio }) => void;
};

/**
 * Editor toolbar for the Image Box block. Free form lets width and height
 * resize independently; every other ratio locks the frame and keeps only the
 * bottom corner handles. A pasted URL shows the image without opening the
 * media picker.
 */
export function ImageBoxBlockToolbar({
  imageUrl,
  aspectRatio,
  onChangeImage,
  onChangeUrl,
  onChange,
}: ImageBoxBlockToolbarProps) {
  return (
    <>
      <button type="button" onClick={onChangeImage} className={FLOATING_TOOLBAR_BUTTON_CLASS}>
        <Pencil aria-hidden="true" className="h-3.5 w-3.5" />
        Change image
      </button>

      <MediaUrlField
        label="Image URL"
        value={imageUrl}
        placeholder="Paste image URL…"
        validate={resolveImageUrlInput}
        onCommit={onChangeUrl}
      />

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Aspect</span>
        <select
          aria-label="Aspect ratio"
          value={aspectRatio}
          onChange={(event) => {
            onChange({ aspectRatio: event.target.value as ImageAspectRatio });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {IMAGE_BOX_ASPECT_RATIO_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
