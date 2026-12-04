import type { SlotComponent } from '@puckeditor/core';
import { cn } from '@/lib/utils';

type EditorSlotBoxProps = {
  slot: SlotComponent;
  isEditing: boolean;
  className?: string;
};

/**
 * Shared slot container used by multi-column presets and SectionBlock so edit-mode
 * dropzone placeholder styling stays consistent and can be updated in one place.
 */
export function EditorSlotBox({ slot: Slot, isEditing, className }: EditorSlotBoxProps) {
  return (
    <Slot
      className={cn(
        'min-w-0',
        isEditing && 'min-h-[64px] rounded border border-dashed border-slate-300/90',
        className
      )}
    />
  );
}
