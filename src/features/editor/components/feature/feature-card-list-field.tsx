import { useId, useMemo } from 'react';
import { ArrowDown, ArrowUp, Copy, Plus, Trash2 } from 'lucide-react';
import { createUsePuck, useGetPuck } from '@puckeditor/core';
import { cn } from '@/lib/utils';

const usePuckSelector = createUsePuck();

type CardSummary = {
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
 * Cards are blocks, so the inspector lists them from the stored tree instead of
 * a repeater prop. Each summary reads the card's first Text block.
 */
function readCards(data: unknown, cardsId: string): CardSummary[] {
  if (!cardsId) return [];

  const page = isRecord(data) ? data : null;
  const node = findNodeById(page?.content, cardsId);
  const cards = node?.props?.items;
  if (!Array.isArray(cards)) return [];

  const summaries: CardSummary[] = [];
  for (const card of cards) {
    if (!isSlotNode(card) || !isRecord(card.props)) continue;
    const cardProps = card.props;
    const cardId = typeof cardProps.id === 'string' ? cardProps.id : '';
    const text = Array.isArray(cardProps.items) ? cardProps.items : [];
    const titleNode = text.find(
      (child): child is SlotNode => isSlotNode(child) && child.type === 'Text'
    );
    summaries.push({ id: cardId, title: plainText(titleNode?.props?.content) });
  }
  return summaries;
}

/**
 * Inspector list for the Features Grid cards.
 *
 * The cards themselves stay real blocks so their title and description can be
 * edited inline on the canvas; this panel only offers the list actions: add,
 * duplicate, reorder and delete. Every action dispatches against the live slot,
 * so no card data is duplicated in the inspector.
 */
export function FeatureCardListField() {
  const getPuck = useGetPuck();
  const fieldId = useId();
  // The field only renders while the card grid is selected, so its id is the
  // selected item. Reading live data keeps the list in sync with canvas drags.
  const cardsId = usePuckSelector((state) => readSelectedId(state.selectedItem));
  const readOnly = usePuckSelector((state) => {
    const value: unknown = state.selectedItem?.readOnly;
    return isRecord(value) && value.items === true;
  });
  const cardsKey = usePuckSelector((state) =>
    JSON.stringify(readCards(state.appState.data, readSelectedId(state.selectedItem)))
  );
  const cards = useMemo(
    () => (cardsId ? (JSON.parse(cardsKey) as CardSummary[]) : []),
    [cardsId, cardsKey]
  );
  const zone = `${cardsId}:items`;

  const insertCard = (index: number) => {
    if (!cardsId) return;
    getPuck().dispatch({
      type: 'insert',
      componentType: 'FeatureCard',
      destinationZone: zone,
      destinationIndex: index,
    });
  };

  const removeCard = (index: number) => {
    if (!cardsId) return;
    getPuck().dispatch({ type: 'remove', zone, index });
  };

  const duplicateCard = (index: number) => {
    if (!cardsId) return;
    getPuck().dispatch({ type: 'duplicate', sourceZone: zone, sourceIndex: index });
  };

  const moveCard = (index: number, offset: -1 | 1) => {
    if (!cardsId) return;
    getPuck().dispatch({
      type: 'reorder',
      destinationZone: zone,
      sourceIndex: index,
      destinationIndex: index + offset,
    });
  };

  const selectCard = (index: number) => {
    if (!cardsId) return;
    getPuck().dispatch({
      type: 'setUi',
      ui: { itemSelector: { index, zone } },
      recordHistory: false,
    });
  };

  return (
    <div className="space-y-2" data-feature-card-list="true">
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-700">Cards</span>
        <span className="text-[11px] tabular-nums text-slate-400">
          {cards.length} {cards.length === 1 ? 'card' : 'cards'}
        </span>
      </div>

      {cards.length === 0 ? (
        <p className="rounded border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
          No cards yet. Add the first one below.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {cards.map((card, index) => {
            const summary = card.title || `Card ${String(index + 1)}`;
            // Cards are reordered on the canvas too, so the list is keyed by id
            // and never by position.
            const itemId = `${fieldId}-${card.id || String(index)}`;

            return (
              <li
                key={itemId}
                className="flex items-center gap-0.5 rounded-md border border-slate-200 bg-white px-1 py-0.5"
              >
                <button
                  type="button"
                  onClick={() => {
                    selectCard(index);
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
                    moveCard(index, -1);
                  }}
                  className={ICON_BUTTON_CLASS}
                >
                  <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                </button>
                <button
                  type="button"
                  aria-label={`Move ${summary} down`}
                  title="Move down"
                  disabled={readOnly || index === cards.length - 1}
                  onClick={() => {
                    moveCard(index, 1);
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
                    duplicateCard(index);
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
                    removeCard(index);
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
        disabled={readOnly || !cardsId}
        onClick={() => {
          insertCard(cards.length);
        }}
        className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        Add card
      </button>
    </div>
  );
}
