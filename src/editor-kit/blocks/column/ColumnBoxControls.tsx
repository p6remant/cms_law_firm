import { type RefObject, useEffect, useRef, useState } from 'react';
import { AlignHorizontalDistributeCenter, GripVertical, MoreVertical } from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FloatingBlockToolbar,
} from '@/features/editor/components/FloatingBlockToolbar';
import { ToolbarPopover } from '@/features/editor/components/ToolbarPopover';
import { useBlockPropsUpdater } from '@/features/editor/hooks/useBlockPropsUpdater';
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
import type { ColumnBlockProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';
import { ColumnBlockToolbar } from '@/editor-kit/blocks/column/ColumnBlockToolbar';

const CORNER_BUTTON_CLASS =
  'inline-flex h-6 w-6 items-center justify-center rounded border border-neutral-300 bg-white/95 text-neutral-500 shadow-sm transition hover:bg-white hover:text-neutral-900 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600';
const CORNER_CONTROLS_CLASS =
  'invisible absolute top-1 z-20 flex items-center gap-1 opacity-0 transition-opacity focus-within:visible focus-within:opacity-100 group-hover/box:visible group-hover/box:opacity-100';
const CORNER_CONTROLS_VISIBLE_CLASS = 'visible opacity-100';

export type ColumnBoxControlsProps = {
  id: string;
  /** Cell root the floating toolbar anchors to. */
  anchorRef: RefObject<HTMLElement | null>;
  /** True while the cell is Puck's selected block. */
  selected: boolean;
  /** True while the cell's floating toolbar should be visible. */
  toolbarOpen: boolean;
  /** Selects the cell and opens its toolbar. */
  onOpenToolbar: () => void;
  /** Dismisses the toolbar until the cell is selected again. */
  onCloseToolbar: () => void;
  horizontalAlign: ColumnBlockProps['horizontalAlign'];
  verticalAlign: ColumnBlockProps['verticalAlign'];
  layout?: Partial<ColumnBlockProps['layout']>;
};

/**
 * Pinned controls for a Box cell: a drag handle in the top-left corner and an
 * ellipsis in the top-right that opens the cell's floating toolbar. They are
 * absolutely positioned so the block content keeps its own place underneath,
 * and they stay out of the way until the box is hovered, focused or selected.
 *
 * The cell root owns Puck's drag ref, so pressing the grip starts a cell drag
 * through the normal event bubble. The menu corner stops pointer presses
 * natively instead: dnd-kit listens on the cell root, and React's synthetic
 * `stopPropagation` runs after that listener.
 *
 * The toolbar itself comes from {@link FloatingBlockToolbar} and follows
 * selection, like every other block, so it inherits the editor's proven
 * stacking, outside-press and pointer-isolation behaviour.
 */
export function ColumnBoxControls({
  id,
  anchorRef,
  selected,
  toolbarOpen,
  onOpenToolbar,
  onCloseToolbar,
  horizontalAlign,
  verticalAlign,
  layout,
}: ColumnBoxControlsProps) {
  const menuCornerRef = useRef<HTMLDivElement>(null);
  const alignTriggerRef = useRef<HTMLButtonElement>(null);
  const updateProps = useBlockPropsUpdater(id);
  const { canDuplicate, canDelete, duplicateBlock, deleteBlock } = useBlockToolbarActions(id);
  const [alignOpen, setAlignOpen] = useState(false);

  // The alignment panel belongs to the toolbar, so it closes with it. Adjusting
  // during render avoids an extra paint with the stale panel.
  const [wasToolbarOpen, setWasToolbarOpen] = useState(toolbarOpen);
  if (wasToolbarOpen !== toolbarOpen) {
    setWasToolbarOpen(toolbarOpen);
    if (!toolbarOpen) {
      setAlignOpen(false);
    }
  }

  // The cell root is Puck's sortable node, so a press on the menu corner has to
  // stop at the corner. React's synthetic stopPropagation is too late: dnd-kit
  // listens on the cell root natively, before React's root handler runs.
  useEffect(() => {
    const corner = menuCornerRef.current;
    if (!corner) return;

    const stopPointerDown = (event: Event) => {
      event.stopPropagation();
    };

    corner.addEventListener('pointerdown', stopPointerDown);
    return () => {
      corner.removeEventListener('pointerdown', stopPointerDown);
    };
  }, []);

  return (
    <>
      <div
        data-box-controls="true"
        className={cn(
          CORNER_CONTROLS_CLASS,
          'left-1',
          (selected || toolbarOpen) && CORNER_CONTROLS_VISIBLE_CLASS
        )}
      >
        <button
          data-puck-drag-handle=""
          type="button"
          aria-label="Drag box"
          title="Drag box"
          className={cn(CORNER_BUTTON_CLASS, 'cursor-grab active:cursor-grabbing')}
        >
          <GripVertical aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>

      <div
        ref={menuCornerRef}
        data-box-controls="true"
        className={cn(
          CORNER_CONTROLS_CLASS,
          'right-1',
          (selected || toolbarOpen) && CORNER_CONTROLS_VISIBLE_CLASS
        )}
      >
        <button
          type="button"
          aria-label="Open box actions"
          aria-expanded={toolbarOpen}
          title="Box actions"
          onClick={() => {
            if (toolbarOpen) {
              onCloseToolbar();
              return;
            }
            onOpenToolbar();
          }}
          className={cn(CORNER_BUTTON_CLASS, toolbarOpen && 'bg-neutral-900 text-white')}
        >
          <MoreVertical aria-hidden="true" className="h-3.5 w-3.5" />
        </button>
      </div>

      <FloatingBlockToolbar
        anchorRef={anchorRef}
        open={toolbarOpen}
        onClose={onCloseToolbar}
        ariaLabel="Cell settings"
        label="Cell"
        componentId={id}
        moveAxis="horizontal"
        onDuplicate={canDuplicate ? duplicateBlock : undefined}
        onDelete={canDelete ? deleteBlock : undefined}
      >
        <button
          ref={alignTriggerRef}
          type="button"
          aria-haspopup="dialog"
          aria-expanded={alignOpen}
          title="Alignment and width"
          onClick={() => {
            setAlignOpen((current) => !current);
          }}
          className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, alignOpen && FLOATING_TOOLBAR_ACTIVE_CLASS)}
        >
          <AlignHorizontalDistributeCenter aria-hidden="true" className="h-3.5 w-3.5" />
          Alignment
        </button>

        {alignOpen ? (
          <ToolbarPopover
            triggerRef={alignTriggerRef}
            open={alignOpen}
            label="Cell alignment"
            width={260}
          >
            <ColumnBlockToolbar
              horizontalAlign={horizontalAlign}
              verticalAlign={verticalAlign}
              layout={layout}
              onChange={(patch) => {
                updateProps(patch);
              }}
            />
          </ToolbarPopover>
        ) : null}
      </FloatingBlockToolbar>
    </>
  );
}
