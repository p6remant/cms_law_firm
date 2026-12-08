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
 *
 * The empty-state height is passed through Puck's `minEmptyHeight` instead of a
 * permanent `min-h` class, so dropping blocks into the section does not leave a
 * reserved gap behind.
 */
export function EditorSlotBox({ puck, zone, isEditing, className }: EditorSlotBoxProps) {
  return (
    <PuckSlot
      puck={puck}
      zone={zone}
      minEmptyHeight={isEditing ? 64 : undefined}
      className={cn(
        'min-w-0',
        isEditing && 'rounded outline-1 outline-dashed outline-slate-300/90',
        className
      )}
    />
  );
}
