import { type PuckContext, type SlotComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import type { LayoutFieldProps } from '@/features/editor/types';
import {
  normalizeColumnRatios,
  type GridColumnCount,
} from '@/features/editor/utils/grid-preset-utils';

type GridPresetRendererProps = {
  id: string;
  puck: PuckContext;
  columns: GridColumnCount;
  defaultRatios: readonly number[];
  gap: number;
  columnRatios?: number[];
  layout?: Partial<LayoutFieldProps>;
  col1: SlotComponent;
  col2?: SlotComponent;
  col3?: SlotComponent;
  col4?: SlotComponent;
  col5?: SlotComponent;
};

function buildGridTemplateColumns(ratios: readonly number[]): string {
  return ratios.map((ratio) => `${String(Math.round(ratio * 100) / 100)}fr`).join(' ');
}

function collectColumnSlots(
  columns: GridColumnCount,
  slots: {
    col1: SlotComponent;
    col2?: SlotComponent;
    col3?: SlotComponent;
    col4?: SlotComponent;
    col5?: SlotComponent;
  }
): SlotComponent[] {
  const all = [slots.col1, slots.col2, slots.col3, slots.col4, slots.col5];
  return all.slice(0, columns).filter((slot): slot is SlotComponent => typeof slot === 'function');
}

/**
 * Renders a multi-column grid preset with clean CSS grid output on the public site
 * and dashed column dropzones in the Puck editor.
 */
export function GridPresetRenderer({
  puck,
  columns,
  defaultRatios,
  gap,
  columnRatios,
  layout,
  col1,
  col2,
  col3,
  col4,
  col5,
}: GridPresetRendererProps) {
  const ratios = normalizeColumnRatios(columnRatios, columns, defaultRatios);
  const columnSlots = collectColumnSlots(columns, { col1, col2, col3, col4, col5 });

  return (
    <BlockLayout layout={layout}>
      <div
        className="grid"
        style={{
          gridTemplateColumns: buildGridTemplateColumns(ratios),
          gap: `${String(gap)}px`,
        }}
      >
        {columnSlots.map((ColSlot, index) =>
          puck.isEditing ? (
            <div
              key={`col-${String(index + 1)}`}
              className="min-h-[72px] min-w-0 rounded border border-dashed border-slate-300/90 p-1"
            >
              <ColSlot className="min-h-[62px] min-w-0" />
            </div>
          ) : (
            <ColSlot key={`col-${String(index + 1)}`} className="min-w-0" />
          )
        )}
      </div>
    </BlockLayout>
  );
}
