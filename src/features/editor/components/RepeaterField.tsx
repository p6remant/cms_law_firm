import { useId, useState } from 'react';
import { ArrowDown, ArrowUp, ChevronRight, Copy, Plus, Trash2 } from 'lucide-react';
import { cn } from '@/lib/utils';

export type RepeaterOption = { label: string; value: string };

export type RepeaterInput =
  | { type: 'text'; key: string; label: string; placeholder?: string }
  | { type: 'textarea'; key: string; label: string; placeholder?: string; rows?: number }
  | { type: 'select'; key: string; label: string; options: RepeaterOption[] };

export type RepeaterItem = object;

type RepeaterFieldProps<T extends RepeaterItem> = {
  id: string;
  label: string;
  value: T[];
  fields: RepeaterInput[];
  defaultItem: T;
  getSummary: (item: T, index: number) => string;
  onChange: (next: T[]) => void;
  readOnly?: boolean;
  addLabel?: string;
};

const ICON_BUTTON_CLASS =
  'inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-slate-500 transition hover:bg-slate-100 hover:text-slate-800 focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-blue-600 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-transparent';

const FIELD_CLASS =
  'w-full rounded border border-slate-200 bg-white px-2 py-1.5 text-xs text-slate-800 outline-none transition focus:border-blue-500 focus:ring-1 focus:ring-blue-500/30';

function readRows<T extends RepeaterItem>(value: unknown): T[] {
  return Array.isArray(value) ? value.filter((item): item is T => Boolean(item)) : [];
}

/**
 * A compact, accessible list editor for homogeneous card content (features,
 * stats, FAQ entries). Unlike Puck's default array field it keeps every item
 * one glance away and gives explicit move up/down, duplicate, and delete
 * actions, which is what makes 5+ cards manageable.
 */
export function RepeaterField<T extends RepeaterItem>({
  id,
  label,
  value,
  fields,
  defaultItem,
  getSummary,
  onChange,
  readOnly = false,
  addLabel = 'Add item',
}: RepeaterFieldProps<T>) {
  const items = readRows<T>(value);
  const fieldId = useId();
  const [openIndex, setOpenIndex] = useState<number | null>(null);

  const commit = (next: T[]) => {
    onChange(next);
  };

  const addItem = () => {
    const next = [...items, { ...defaultItem }];
    commit(next);
    setOpenIndex(next.length - 1);
  };

  const duplicateItem = (index: number) => {
    const source = items[index];
    if (!source) return;
    const next = [...items];
    next.splice(index + 1, 0, { ...source });
    commit(next);
    setOpenIndex(index + 1);
  };

  const removeItem = (index: number) => {
    const next = items.filter((_, position) => position !== index);
    commit(next);
    setOpenIndex((current) => {
      if (current === null) return null;
      if (current === index) return null;
      return current > index ? current - 1 : current;
    });
  };

  const moveItem = (index: number, offset: -1 | 1) => {
    const target = index + offset;
    if (target < 0 || target >= items.length) return;
    const next = [...items];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(target, 0, moved);
    commit(next);
    setOpenIndex((current) => (current === index ? target : current));
  };

  const updateItem = (index: number, key: string, nextValue: unknown) => {
    commit(
      items.map((item, position) => (position === index ? { ...item, [key]: nextValue } : item))
    );
  };

  return (
    <div className="space-y-2" data-repeater-field={id}>
      <div className="flex items-center justify-between gap-2">
        <span className="text-[11px] font-medium text-slate-700">{label}</span>
        <span className="text-[11px] tabular-nums text-slate-400">
          {items.length} {items.length === 1 ? 'item' : 'items'}
        </span>
      </div>

      {items.length === 0 ? (
        <p className="rounded border border-dashed border-slate-300 bg-slate-50 px-3 py-4 text-center text-xs text-slate-500">
          No items yet. Add the first one below.
        </p>
      ) : (
        <ul className="space-y-1.5">
          {items.map((item, index) => {
            const isOpen = openIndex === index;
            const summary = getSummary(item, index);
            const itemId = `${fieldId}-${String(index)}`;

            return (
              <li
                // Index-based keys stay stable while the summary text changes, so
                // typing in a title/answer field never remounts the input.
                key={itemId}
                className="overflow-hidden rounded-md border border-slate-200 bg-white"
              >
                <div className="flex items-center gap-0.5 px-1 py-0.5">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`${itemId}-panel`}
                    onClick={() => {
                      setOpenIndex(isOpen ? null : index);
                    }}
                    className="flex min-w-0 flex-1 items-center gap-1.5 rounded px-1.5 py-1 text-left transition hover:bg-slate-50"
                  >
                    <ChevronRight
                      aria-hidden="true"
                      className={cn(
                        'h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform',
                        isOpen && 'rotate-90'
                      )}
                    />
                    <span className="truncate text-xs font-medium text-slate-700">
                      {summary || `Item ${String(index + 1)}`}
                    </span>
                  </button>

                  <button
                    type="button"
                    aria-label={`Move ${summary || 'item'} up`}
                    title="Move up"
                    disabled={readOnly || index === 0}
                    onClick={() => {
                      moveItem(index, -1);
                    }}
                    className={ICON_BUTTON_CLASS}
                  >
                    <ArrowUp aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Move ${summary || 'item'} down`}
                    title="Move down"
                    disabled={readOnly || index === items.length - 1}
                    onClick={() => {
                      moveItem(index, 1);
                    }}
                    className={ICON_BUTTON_CLASS}
                  >
                    <ArrowDown aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Duplicate ${summary || 'item'}`}
                    title="Duplicate"
                    disabled={readOnly}
                    onClick={() => {
                      duplicateItem(index);
                    }}
                    className={ICON_BUTTON_CLASS}
                  >
                    <Copy aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                  <button
                    type="button"
                    aria-label={`Delete ${summary || 'item'}`}
                    title="Delete"
                    disabled={readOnly}
                    onClick={() => {
                      removeItem(index);
                    }}
                    className={cn(ICON_BUTTON_CLASS, 'hover:bg-red-50 hover:text-red-600')}
                  >
                    <Trash2 aria-hidden="true" className="h-3.5 w-3.5" />
                  </button>
                </div>

                {isOpen ? (
                  <div
                    id={`${itemId}-panel`}
                    className="space-y-2 border-t border-slate-200 bg-slate-50/60 p-2"
                  >
                    {fields.map((input) => {
                      const inputId = `${itemId}-${input.key}`;
                      const rawValue = (item as Record<string, unknown>)[input.key];
                      const value = typeof rawValue === 'string' ? rawValue : '';

                      return (
                        <label key={input.key} className="block" htmlFor={inputId}>
                          <span className="mb-0.5 block text-[11px] font-medium text-slate-600">
                            {input.label}
                          </span>
                          {input.type === 'textarea' ? (
                            <textarea
                              id={inputId}
                              value={value}
                              rows={input.rows ?? 3}
                              placeholder={input.placeholder}
                              readOnly={readOnly}
                              onChange={(event) => {
                                updateItem(index, input.key, event.target.value);
                              }}
                              className={cn(FIELD_CLASS, 'resize-y')}
                            />
                          ) : input.type === 'select' ? (
                            <select
                              id={inputId}
                              value={value}
                              disabled={readOnly}
                              onChange={(event) => {
                                updateItem(index, input.key, event.target.value);
                              }}
                              className={FIELD_CLASS}
                            >
                              {input.options.map((option) => (
                                <option key={option.value} value={option.value}>
                                  {option.label}
                                </option>
                              ))}
                            </select>
                          ) : (
                            <input
                              id={inputId}
                              type="text"
                              value={value}
                              placeholder={input.placeholder}
                              readOnly={readOnly}
                              onChange={(event) => {
                                updateItem(index, input.key, event.target.value);
                              }}
                              className={FIELD_CLASS}
                            />
                          )}
                        </label>
                      );
                    })}
                  </div>
                ) : null}
              </li>
            );
          })}
        </ul>
      )}

      <button
        type="button"
        disabled={readOnly}
        onClick={addItem}
        className="flex w-full items-center justify-center gap-1.5 rounded border border-dashed border-slate-300 bg-white px-2 py-1.5 text-xs font-medium text-slate-600 transition hover:border-slate-400 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
      >
        <Plus aria-hidden="true" className="h-3.5 w-3.5" />
        {addLabel}
      </button>
    </div>
  );
}
