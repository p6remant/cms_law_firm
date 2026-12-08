import type { PuckContext } from '@puckeditor/core';
import type { VideoBlockProps } from '@/features/editor/types';
import VideoRenderer from './VideoRenderer.tsx';

export type VideoEditorProps = VideoBlockProps & {
  puck?: Partial<PuckContext>;
};

export default function VideoEditor({ puck, ...props }: VideoEditorProps) {
  const isEditing = puck?.isEditing === true;

  return (
    <VideoRenderer {...props} disableAutoPlay={isEditing} disableIframePointerEvents={isEditing} />
  );
}
