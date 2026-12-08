import { ChevronDown } from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { normalizeColorToHex } from '@/features/editor/utils/inline-toolbar-utils';
import { cn } from '@/lib/utils';

export type ColorSwatchPopoverProps = {
  /** Visible trigger label, e.g. `Background` or `Color`. */
  label: string;
  /** Current colour. An empty string means "none" or "inherit". */
  value: string;
  swatches: readonly string[];
  /** Adds a `None` chip that emits an empty string. */
  allowNone?: boolean;
  noneLabel?: string;
  isOpen: boolean;
  onToggle: () => void;
  onChange: (value: string) => void;
};

/**
 * Colour control for the block toolbars: a toolbar button showing the current
 * swatch, and a popover with preset swatches plus a native colour input.
 *
 * Unlike the inline text toolbar this popover stays open after a pick, so the
 * canvas behind it can be compared across swatches. Dismissal is owned by the
 * parent toolbar, which keeps a single popover open at a time.
 */
export function ColorSwatchPopover({
  label,
  value,
  swatches,
  allowNone = false,
  noneLabel = 'None',
  isOpen,
  onToggle,
  onChange,
}: ColorSwatchPopoverProps) {
  const normalizedValue = normalizeColorToHex(value);
  const hasValue = value.trim().length > 0;
  const chipLabel = hasValue ? value.trim().toUpperCase() : noneLabel;

  return (
    <div className="relative">
      <button
        type="button"
        aria-label={label}
        aria-haspopup="dialog"
        aria-expanded={isOpen}
        title={label}
        onClick={onToggle}
        className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, isOpen && FLOATING_TOOLBAR_ACTIVE_CLASS)}
      >
        <span
          aria-hidden="true"
          className={cn(
            'h-3.5 w-3.5 rounded-xs border border-neutral-600',
            !hasValue &&
              'bg-[linear-gradient(135deg,transparent_45%,#f87171_45%,#f87171_55%,transparent_55%)]'
          )}
          style={hasValue ? { backgroundColor: value } : undefined}
        />
        <span className="hidden sm:inline">{label}</span>
        <ChevronDown aria-hidden="true" className="h-3 w-3 text-neutral-400" />
      </button>

      {isOpen ? (
        <div
          role="dialog"
          aria-label={`${label} colour`}
          className="absolute top-[calc(100%+4px)] left-0 z-50 w-[236px] rounded-md border border-neutral-700 bg-neutral-900 p-2.5 shadow-xl group-data-[placement=below]:top-auto group-data-[placement=below]:bottom-9"
        >
          <div className="flex items-center justify-between">
            <span className={FLOATING_TOOLBAR_LABEL_CLASS}>{label}</span>
            <span className="font-mono text-[10px] text-neutral-500">{chipLabel}</span>
          </div>

          <div className="mt-2 grid grid-cols-6 gap-1.5">
            {swatches.map((swatch) => {
              const isSelected = normalizeColorToHex(swatch) === normalizedValue;
              return (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Colour ${swatch}`}
                  aria-pressed={isSelected}
                  title={swatch}
                  onClick={() => {
                    onChange(swatch);
                  }}
                  style={{ backgroundColor: swatch }}
                  className={cn(
                    'h-6 w-full rounded-sm border border-neutral-600 transition',
                    isSelected && 'ring-2 ring-sky-400 ring-offset-1 ring-offset-neutral-900'
                  )}
                />
              );
            })}
          </div>

          <div className="mt-2 flex items-center gap-1.5 border-t border-neutral-800 pt-2">
            {allowNone ? (
              <button
                type="button"
                aria-pressed={!hasValue}
                onClick={() => {
                  onChange('');
                }}
                className={cn(
                  'inline-flex h-7 items-center gap-1.5 rounded px-2 text-[11px] font-medium text-neutral-300 transition hover:bg-neutral-800 hover:text-white',
                  !hasValue && FLOATING_TOOLBAR_ACTIVE_CLASS
                )}
              >
                <span
                  aria-hidden="true"
                  className="h-3 w-3 rounded-xs border border-neutral-600 bg-[linear-gradient(135deg,transparent_45%,#f87171_45%,#f87171_55%,transparent_55%)]"
                />
                {noneLabel}
              </button>
            ) : null}

            <label className="ml-auto inline-flex h-7 cursor-pointer items-center gap-1.5 rounded px-1.5 text-[11px] font-medium text-neutral-300 transition hover:bg-neutral-800 hover:text-white">
              <input
                type="color"
                aria-label={`Custom ${label.toLowerCase()}`}
                value={normalizedValue ?? '#ffffff'}
                onChange={(event) => {
                  onChange(event.target.value);
                }}
                className="h-4 w-4 cursor-pointer border-0 bg-transparent p-0"
              />
              Custom
            </label>
          </div>
        </div>
      ) : null}
    </div>
  );
}
