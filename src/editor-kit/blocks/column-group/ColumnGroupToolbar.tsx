import { Plus } from 'lucide-react';
import {
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import type { ColumnGroupWidthMode } from '@/features/editor/types';

type ColumnGroupToolbarProps = {
  widthMode: ColumnGroupWidthMode;
  onAddCell: () => void;
  onWidthModeChange: (mode: ColumnGroupWidthMode) => void;
};

/**
 * Toolbar for a Column collection: append a cell, and choose whether the cells
 * share the row equally or keep their own widths. Alignment, gap and direction
 * live in the Style panel; each cell owns its own alignment and width.
 */
export function ColumnGroupToolbar({
  widthMode,
  onAddCell,
  onWidthModeChange,
}: ColumnGroupToolbarProps) {
  return (
    <>
      <button
        type="button"
        onClick={onAddCell}
        className={FLOATING_TOOLBAR_BUTTON_CLASS}
        title="Add a cell at the end"
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        Add cell
      </button>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className="text-[11px] font-medium text-neutral-400">Widths</span>
        <select
          aria-label="Cell width distribution"
          value={widthMode}
          onChange={(event) => {
            onWidthModeChange(event.target.value === 'custom' ? 'custom' : 'equal');
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          <option value="equal">Equal</option>
          <option value="custom">Custom</option>
        </select>
      </label>
    </>
  );
}
