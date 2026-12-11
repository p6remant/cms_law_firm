import { useId, useMemo } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';
import { cn } from '@/lib/utils';

const usePuckSelector = createUsePuck();

type BlockSummary = {
  id: string;
  title: string;
};

const ICON_BUTTON_CLASS =
  'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent';

type SlotNode = {
  type?: string;
  props?: Record<string, unknown>;
};

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isSlotNode(value: unknown): value is SlotNode {
  return isRecord(value) && (value.type === undefined || typeof value.type === 'string');
}

/** Deep-searches the stored page data for the node with the given id. */
function findNodeById(content: unknown, nodeId: string): SlotNode | null {
  if (!Array.isArray(content)) return null;

  for (const entry of content) {
    if (!isSlotNode(entry)) continue;
    const props = entry.props ?? {};
    if (props.id === nodeId) return entry;

    for (const value of Object.values(props)) {
      if (!Array.isArray(value)) continue;
      const found = findNodeById(value, nodeId);
      if (found) return found;
    }
  }

  return null;
}

function plainText(value: unknown): string {
  return typeof value === 'string' ? value.replace(/<[^>]*>/g, '').trim() : '';
}

/** Id of the selected block, or an empty string when nothing is selected. */
function readSelectedId(selectedItem: unknown): string {
  if (!isRecord(selectedItem) || !isRecord(selectedItem.props)) return '';
  const id = selectedItem.props.id;
  return typeof id === 'string' ? id : '';
}

/**
 * Rows are blocks, so the inspector lists them from the stored tree instead of a
 * repeater prop. Each summary reads the first Text block inside the configured
 * slot, so cards read `items` while FAQ rows read `question`.
 */
function readBlocks(data: unknown, listId: string, summarySlot: string): BlockSummary[] {
  if (!listId) return [];

  const page = isRecord(data) ? data : null;
  const node = findNodeById(page?.content, listId);
  const blocks = node?.props?.items;
  if (!Array.isArray(blocks)) return [];

  const summaries: BlockSummary[] = [];
  for (const block of blocks) {
    if (!isSlotNode(block) || !isRecord(block.props)) continue;
    const blockProps = block.props;
    const blockId = typeof blockProps.id === 'string' ? blockProps.id : '';
    const text = Array.isArray(blockProps[summarySlot]) ? blockProps[summarySlot] : [];
    const titleNode = text.find(
      (child): child is SlotNode => isSlotNode(child) && child.type === 'Text'
    );
    summaries.push({ id: blockId, title: plainText(titleNode?.props?.content) });
  }
  return summaries;
}

type SlotBlockListFieldProps = {
  /** Group label, e.g. "Cards", "Rows" or "Questions". */
  label: string;
  /** Component type inserted by the add action. */
  componentType: string;
  /** Singular noun used by the rows, empty state and add button. */
  itemNoun: string;
  /** Title prefix used when a row has no copy yet. */
  itemLabel: string;
  /**
   * Slot that holds the row's editable summary Text. Defaults to `items`, which
   * is the slot every card and feature row uses for its copy.
   */
  summarySlot?: string;
};

/**
 * Inspector list for a block whose children live in an `items` slot.
 *
 * The children themselves stay real blocks so their title and description can be
 * edited inline on the canvas; this panel only offers the list actions: add,
 * duplicate, reorder and delete. Every action dispatches against the live slot,
 * so no child data is duplicated in the inspector.
 */
export function SlotBlockListField({
  label,
  componentType,
  itemNoun,
  itemLabel,
  summarySlot = 'items',
}: SlotBlockListFieldProps) {
  const getPuck = useGetPuck();
  const fieldId = useId();
  // The field only renders while the container block is selected, so its id is
  // the selected item. Reading live data keeps the list in sync with canvas drags.
  const listId = usePuckSelector((state) => readSelectedId(state.selectedItem));
  const readOnly = usePuckSelector((state) => {
    const value: unknown = state.selectedItem?.readOnly;
    return isRecord(value) && value.items === true;
  });
  const blocksKey = usePuckSelector((state) =>
    JSON.stringify(readBlocks(state.appState.data, readSelectedId(state.selectedItem), summarySlot))
  );
  const blocks = useMemo(
    () => (listId ? (JSON.parse(blocksKey) as BlockSummary[]) : []),
    [listId, blocksKey]
  );
  const zone = `${listId}:items`;
  const pluralNoun = `${itemNoun}s`;

  const insertBlock = (index: number) => {
    if (!listId) return;
    getPuck().dispatch({
      type: 'insert',
      componentType,
      destinationZone: zone,
      destinationIndex: index,
    });
  };

  const removeBlock = (index: number) => {
    if (!listId) return;
    getPuck().dispatch({ type: 'remove', zone, index });
  };

  const duplicateBlock = (index: number) => {
    if (!listId) return;
    getPuck().dispatch({ type: 'duplicate', sourceZone: zone, sourceIndex: index });
  };

  const moveBlock = (index: number, offset: -1 | 1) => {
    if (!listId) return;
    getPuck().dispatch({
      type: 'reorder',
      destinationZone: zone,
      sourceIndex: index,
      destinationIndex: index + offset,
    });
  };

  const selectBlock = (index: number) => {
    if (!listId) return;
    getPuck().dispatch({
      type: 'setUi',
      ui: { itemSelector: { index, zone } },
      recordHistory: false,
    });
  };

  return (
    <div className="space-y-2" data-slot-block-list={componentType}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-700">{label}</span>
        <span className="text-[11px] tabular-nums text-slate-400">
          {blocks.length} {blocks.length === 1 ? itemNoun : pluralNoun}
        </span>
      </div>

      {blocks.length === 0 ? (
        <p className="rounded border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
          No {pluralNoun} yet. Add the first one below.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {blocks.map((block, index) => {
            const summary = block.title || `${itemLabel} ${String(index + 1)}`;
            // Rows are reordered on the canvas too, so the list is keyed by id
            // and never by position.
            const itemId = `${fieldId}-${block.id || String(index)}`;

            return (
              <li
                key={itemId}
                className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-1 py-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    selectBlock(index);
                  }}
                  className="min-w-0 flex-1 rounded px-1.5 py-1 text-left transition hover:bg-slate-50"
                >
                  <span className="flex items-baseline gap-1.5">
                    <span className="text-[10px] tabular-nums text-slate-400">{index + 1}.</span>
                    <span className="truncate text-xs font-medium text-slate-700">{summary}</span>
                  </span>
                </button>

                <button
                  type="button"
                  aria-label={`Move ${summary} up`}
                  title="Move up"
                  disabled={readOnly || index === 0}
                  onClick={() => {
                    moveBlock(index, -1);
                  }}
                  className={ICON_BUTTON_CLASS}
                >
                  <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${summary} down`}
                  title="Move down"
                  disabled={readOnly || index === blocks.length - 1}
                  onClick={() => {
                    moveBlock(index, 1);
                  }}
                  className={ICON_BUTTON_CLASS}
                >
                  <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Duplicate ${summary}`}
                  title="Duplicate"
                  disabled={readOnly}
                  onClick={() => {
                    duplicateBlock(index);
                  }}
                  className={ICON_BUTTON_CLASS}
                >
                  <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${summary}`}
                  title="Delete"
                  disabled={readOnly}
                  onClick={() => {
                    removeBlock(index);
                  }}
                  className={cn(ICON_BUTTON_CLASS, 'hover:bg-red-50 hover:text-red-600')}
                >
                  <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        disabled={readOnly || !listId}
        onClick={() => {
          insertBlock(blocks.length);
        }}
        className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        Add {itemNoun}
      </button>
    </div>
  );
}
