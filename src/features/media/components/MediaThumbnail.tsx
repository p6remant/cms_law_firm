import { useState } from 'react';
import { Film, Image as ImageIcon } from 'lucide-react';
import { getMediaKind, resolveMediaFileUrl } from '../api/media-api.ts';
import type { WebsiteMediaItem } from '../types.ts';

/**
 * Renders a media library thumbnail for either an image preview or a video
 * fallback badge. Shared by the Media panel and the image picker dialog.
 */
export function MediaThumbnail({ item }: { item: WebsiteMediaItem }) {
  const [hasImageError, setHasImageError] = useState(false);
  const kind = getMediaKind(item.file);
  const fileUrl = resolveMediaFileUrl(item.file);

  if (kind === 'image' && fileUrl && !hasImageError) {
    return (
      <img
        src={fileUrl}
        alt={item.name}
        loading="lazy"
        onError={() => {
          setHasImageError(true);
        }}
        className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
      />
    );
  }

  return (
    <div
      aria-label={kind === 'video' ? 'Video preview' : 'Image preview unavailable'}
      className={`flex h-full w-full items-center justify-center ${
        kind === 'video' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'
      }`}
    >
      {kind === 'video' ? <Film className="h-7 w-7" /> : <ImageIcon className="h-7 w-7" />}
      {kind === 'video' && (
        <span className="absolute bottom-2 left-2 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-white">
          VIDEO
        </span>
      )}
    </div>
  );
}
