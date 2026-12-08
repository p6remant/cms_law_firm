import { type CSSProperties, useRef } from 'react';
import type { PuckContext, SlotComponent } from '@puckeditor/core';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { FloatingBlockToolbar } from '@/features/editor/components/FloatingBlockToolbar';
import { PuckSlot } from '@/features/editor/components/PuckSlot';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import { useSelectedBlockToolbar } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { GridBlockProps } from '@/features/editor/types';

type GridContentProps = Omit<GridBlockProps, 'items'> & {
  items?: SlotComponent;
};

type GridBlockComponentProps = GridContentProps & {
  id: string;
  puck: PuckContext;
};

const COLUMN_OPTIONS = [1, 2, 3, 4, 5] as const;

function resolveColumns(value: unknown): GridBlockProps['columns'] {
  return value === 1 || value === 2 || value === 3 || value === 4 || value === 5 ? value : 3;
}

function resolveGap(value: unknown): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return 16;
  return Math.min(64, Math.max(0, Math.round(value)));
}

function gridStyle(columns: GridBlockProps['columns'], gap: number): CSSProperties {
  return {
    display: 'grid',
    gridTemplateColumns: `repeat(${String(columns)}, minmax(0, 1fr))`,
    gap: `${String(gap)}px`,
  };
}

function GridBlockPublic({ items, columns, gap, layout }: GridContentProps) {
  const Items = items;
  const resolvedColumns = resolveColumns(columns);
  const resolvedGap = resolveGap(gap);
  return (
    <BlockLayout layout={layout}>
      {Items ? <Items className="min-w-0" style={gridStyle(resolvedColumns, resolvedGap)} /> : null}
    </BlockLayout>
  );
}

function GridBlockEditor({ id, puck, layout, columns, gap }: GridBlockComponentProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { isToolbarOpen, closeToolbar } = useSelectedBlockToolbar(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const resolvedColumns = resolveColumns(columns);
  const resolvedGap = resolveGap(gap);

  return (
    <>
      <div ref={rootRef}>
        <BlockLayout layout={layout}>
          <PuckSlot
            puck={puck}
            zone="items"
            className="min-w-0"
            style={gridStyle(resolvedColumns, resolvedGap)}
            minEmptyHeight={40}
          />
        </BlockLayout>
      </div>

      <FloatingBlockToolbar
        anchorRef={rootRef}
        open={isToolbarOpen}
        onClose={closeToolbar}
        ariaLabel="Grid settings"
        label="Grid"
        componentId={id}
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <label className="flex items-center gap-1.5 text-[11px] text-neutral-300">
          Cols
          <select
            aria-label="Grid columns"
            value={resolvedColumns}
            onChange={(event) => {
              updateProps({ columns: Number(event.target.value) });
            }}
            className="h-8 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100"
          >
            {COLUMN_OPTIONS.map((value) => (
              <option key={value} value={value}>
                {value}
              </option>
            ))}
          </select>
        </label>
        <label className="flex items-center gap-1.5 text-[11px] text-neutral-300">
          Gap
          <input
            type="number"
            min={0}
            max={64}
            value={resolvedGap}
            onChange={(event) => {
              const next = Number(event.target.value);
              updateProps({ gap: Number.isFinite(next) ? Math.min(64, Math.max(0, next)) : 0 });
            }}
            className="h-8 w-16 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100"
          />
        </label>
      </FloatingBlockToolbar>
    </>
  );
}

export function GridBlock({ puck, ...props }: GridBlockComponentProps) {
  if (!puck.isEditing) {
    return <GridBlockPublic {...props} />;
  }
  return <GridBlockEditor puck={puck} {...props} />;
}
