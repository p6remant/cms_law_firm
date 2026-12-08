import { MapRenderer, type MapRendererProps } from '@/features/editor/content-blocks/map';

export function MapBlock(props: MapRendererProps) {
  return <MapRenderer {...props} />;
}

export default MapBlock;
