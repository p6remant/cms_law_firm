import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Columns3, Minus, Plus, Trash2 } from 'lucide-react';
import {
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import type { ColumnsCount } from '@/features/editor/types';
import {
  MAX_COLUMN_COUNT,
  MIN_COLUMN_COUNT,
  getColumnPresets,
  matchColumnPreset,
} from '@/features/editor/utils/columns-utils';

export type ColumnsBlockToolbarProps = {
  columnCount: ColumnsCount;
  ratios: number[];
  gap: number;
  /** Blocks in each column, summed across every row. */
  columnItemCounts: number[];
  onAddColumn: () => void;
  onRemoveLastColumn: () => void;
  onMoveColumn: (from: number, to: number) => void;
  onRemoveColumn: (index: number) => void;
  onSelectPreset: (ratios: number[]) => void;
  onGapChange: (gap: number) => void;
};

/**
 * High-frequency grid controls. The compact column list is the fallback for
 * delete/reorder when the header strip is hidden by the responsive step-down.
 */
export function ColumnsBlockToolbar({
  columnCount,
  ratios,
  gap,
  columnItemCounts,
  onAddColumn,
  onRemoveLastColumn,
  onMoveColumn,
  onRemoveColumn,
  onSelectPreset,
  onGapChange,
}: ColumnsBlockToolbarProps) {
  const [listOpen, setListOpen] = useState(false);
  const listRef = useRef<HTMLDivElement>(null);

  const presets = getColumnPresets(columnCount);
  const activePreset = matchColumnPreset(ratios, columnCount);
  const canAddColumn = columnCount < MAX_COLUMN_COUNT;
  const canRemoveColumn = columnCount > MIN_COLUMN_COUNT;

  useEffect(() => {
    if (!listOpen) return;

    const doc = listRef.current?.ownerDocument ?? document;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node | null;
      if (target && listRef.current?.contains(target)) return;
      setListOpen(false);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setListOpen(false);
      }
    };

    doc.addEventListener('pointerdown', handlePointerDown, true);
    doc.addEventListener('keydown', handleKeyDown, true);

    return () => {
      doc.removeEventListener('pointerdown', handlePointerDown, true);
      doc.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [listOpen]);

  return (
    <>
      <div className="flex items-center gap-0.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Cols</span>
        <button
          type="button"
          aria-label="Remove the last column"
          title="Remove last column"
          disabled={!canRemoveColumn}
          onClick={onRemoveLastColumn}
          className={`${FLOATING_TOOLBAR_ICON_BUTTON_CLASS} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <Minus aria-hidden="true" className="h-4 w-4" />
        </button>
        <span
          aria-live="polite"
          className="min-w-4 text-center text-xs font-semibold tabular-nums text-neutral-100"
        >
          {columnCount}
        </span>
        <button
          type="button"
          aria-label="Add a column at the end"
          title="Add column"
          disabled={!canAddColumn}
          onClick={onAddColumn}
          className={`${FLOATING_TOOLBAR_ICON_BUTTON_CLASS} disabled:cursor-not-allowed disabled:opacity-40`}
        >
          <Plus aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <div ref={listRef} className="relative">
        <button
          type="button"
          aria-label="Column list"
          aria-haspopup="menu"
          aria-expanded={listOpen}
          title="Columns"
          onClick={() => {
            setListOpen((current) => !current);
          }}
          className={`${FLOATING_TOOLBAR_ICON_BUTTON_CLASS} w-auto gap-1 px-1.5`}
        >
          <Columns3 aria-hidden="true" className="h-4 w-4" />
        </button>

        {listOpen ? (
          <div
            role="menu"
            aria-label="Columns"
            className="absolute top-full right-0 z-50 mt-1 w-64 rounded-md border border-neutral-700 bg-neutral-900 p-1 shadow-xl"
          >
            {Array.from({ length: columnCount }, (_, index) => {
              const itemCount = columnItemCounts[index] ?? 0;

              return (
                <div
                  key={`column-list-${String(index)}`}
                  className="flex items-center gap-1.5 rounded px-1.5 py-1 text-[11px] text-neutral-200"
                >
                  <span className="font-medium">Col {index + 1}</span>
                  <span className="tabular-nums text-neutral-400">
                    {Math.round(ratios[index] ?? 0)}%
                  </span>
                  <span className="text-neutral-500">
                    · {itemCount} block{itemCount === 1 ? '' : 's'}
                  </span>
                  <span className="ml-auto flex items-center gap-0.5">
                    <button
                      type="button"
                      aria-label={`Move column ${String(index + 1)} left`}
                      disabled={index === 0}
                      onClick={() => {
                        onMoveColumn(index, index - 1);
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowLeft aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Move column ${String(index + 1)} right`}
                      disabled={index >= columnCount - 1}
                      onClick={() => {
                        onMoveColumn(index, index + 1);
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded text-neutral-300 hover:bg-neutral-800 hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      aria-label={`Delete column ${String(index + 1)}`}
                      disabled={!canRemoveColumn}
                      onClick={() => {
                        onRemoveColumn(index);
                      }}
                      className="flex h-6 w-6 items-center justify-center rounded text-red-400 hover:bg-neutral-800 hover:text-red-300 disabled:cursor-not-allowed disabled:opacity-30"
                    >
                      <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                    </button>
                  </span>
                </div>
              );
            })}
          </div>
        ) : null}
      </div>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Widths</span>
        <select
          aria-label="Column widths"
          value={activePreset ?? 'custom'}
          onChange={(event) => {
            const preset = presets.find((entry) => entry.label === event.target.value);
            if (preset) {
              onSelectPreset(preset.ratios);
            }
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {presets.map((preset) => (
            <option key={preset.label} value={preset.label}>
              {preset.label}
            </option>
          ))}
          {activePreset === null ? (
            <option value="custom" disabled>
              Custom
            </option>
          ) : null}
        </select>
      </label>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Gap</span>
        <input
          type="number"
          min={0}
          max={64}
          step={1}
          aria-label="Gap between columns in pixels"
          value={gap}
          onChange={(event) => {
            const next = Number.parseFloat(event.target.value);
            if (Number.isFinite(next)) {
              onGapChange(next);
            }
          }}
          className={`${FLOATING_TOOLBAR_FIELD_CLASS} w-14`}
        />
      </label>
    </>
  );
}
