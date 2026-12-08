import { VideoRenderer, type VideoRendererProps } from '@/features/editor/content-blocks/video';

export function VideoBlock(props: VideoRendererProps) {
  return <VideoRenderer {...props} />;
}

export default VideoBlock;
