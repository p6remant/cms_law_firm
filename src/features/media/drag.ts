import type { MediaKind } from './types.ts';

/** Custom MIME so only media cards can satisfy the drop target. */
export const MEDIA_DRAG_MIME = 'application/x-cms-media';

export type MediaDragPayload = {
  url: string;
  name: string;
  kind: MediaKind;
};

type DragDataReader = {
  getData(format: string): string;
};

type DragDataWriter = {
  setData(format: string, data: string): void;
  effectAllowed: string;
};

function isMediaPayload(value: unknown): value is MediaDragPayload {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const candidate = value as Partial<MediaDragPayload>;
  return (
    typeof candidate.url === 'string' &&
    candidate.url.length > 0 &&
    typeof candidate.name === 'string' &&
    (candidate.kind === 'image' || candidate.kind === 'video')
  );
}

/** Writes the dragged media onto the transfer as JSON plus a text fallback. */
export function writeMediaDragPayload(
  dataTransfer: DragDataWriter | null | undefined,
  payload: MediaDragPayload
): void {
  if (!dataTransfer) {
    return;
  }

  dataTransfer.effectAllowed = 'copy';
  dataTransfer.setData(MEDIA_DRAG_MIME, JSON.stringify(payload));
  dataTransfer.setData('text/plain', payload.url);
}

/**
 * True while a media card is being dragged. Browsers hide the data during
 * `dragover`, so the drop target has to look at the advertised types.
 */
export function hasMediaDragPayload(dataTransfer: { types?: readonly string[] } | null): boolean {
  if (!dataTransfer?.types) {
    return false;
  }

  return Array.from(dataTransfer.types).includes(MEDIA_DRAG_MIME);
}

/** Reads the payload on drop, rejecting anything that is not a media drag. */
export function readMediaDragPayload(
  dataTransfer: DragDataReader | null | undefined
): MediaDragPayload | null {
  const raw = dataTransfer?.getData(MEDIA_DRAG_MIME);
  if (!raw) {
    return null;
  }

  try {
    const parsed: unknown = JSON.parse(raw);
    return isMediaPayload(parsed) ? parsed : null;
  } catch {
    return null;
  }
}
