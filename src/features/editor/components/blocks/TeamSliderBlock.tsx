import { TeamsRenderer, type TeamsRendererProps } from '@/features/editor/content-blocks/teams';

export function TeamSliderBlock(props: TeamsRendererProps) {
  return <TeamsRenderer {...props} />;
}

export default TeamSliderBlock;
