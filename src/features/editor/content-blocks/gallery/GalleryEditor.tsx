import type { PuckContext } from '@puckeditor/core';
import type { ImageBlockProps } from '@/features/editor/types';
import GalleryRenderer from './GalleryRenderer.tsx';

export type GalleryEditorProps = ImageBlockProps & {
  puck?: Partial<PuckContext>;
};

export default function GalleryEditor({ puck, ...props }: GalleryEditorProps) {
  const isEditing = puck?.isEditing === true;

  return <GalleryRenderer {...props} disableLightbox={isEditing} />;
}
