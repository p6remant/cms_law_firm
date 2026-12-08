import {
  GalleryRenderer,
  type GalleryRendererProps,
} from '@/features/editor/content-blocks/gallery';

export function ImageBlock(props: GalleryRendererProps) {
  return <GalleryRenderer {...props} />;
}

export default ImageBlock;
