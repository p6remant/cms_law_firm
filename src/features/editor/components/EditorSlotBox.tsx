import type { PuckContext } from '@puckeditor/core';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { cn } from '@/lib/utils';

type EditorSlotBoxProps = {
  puck: PuckContext;
  zone: string;
  isEditing: boolean;
  className?: string;
};

/**
 * Shared slot container used by SectionBlock so edit-mode dropzone placeholder
 * styling stays consistent. Rendered through the stable slot element so typing
 * inside a nested block does not remount the subtree.
 */
export function EditorSlotBox({ puck, zone, isEditing, className }: EditorSlotBoxProps) {
  return (
    <PuckSlot
      puck={puck}
      zone={zone}
      className={cn(
        'min-w-0',
        isEditing && 'min-h-[64px] rounded border border-dashed border-slate-300/90',
        className
      )}
    />
  );
}
