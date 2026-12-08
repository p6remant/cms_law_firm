import type { PuckContext } from '@puckeditor/core';
import type { TeamSliderProps } from '@/features/editor/types';
import TeamsRenderer from './TeamsRenderer.tsx';

export type TeamsEditorProps = TeamSliderProps & {
  puck?: Partial<PuckContext>;
};

export default function TeamsEditor({ puck, ...props }: TeamsEditorProps) {
  const isEditing = puck?.isEditing === true;

  return <TeamsRenderer {...props} disableAutoScroll={isEditing} />;
}
