import { Columns3, Rows3 } from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import type { ColumnsAlignItems, RowDistribution, RowProps } from '@/features/editor/types';
import { cn } from '@/lib/utils';

type RowBlockToolbarProps = {
  direction: RowProps['direction'];
  justify: RowProps['justify'];
  alignItems: ColumnsAlignItems;
  gap: number;
  distribution: RowDistribution;
  sticky: boolean;
  onChange: (patch: Partial<RowProps>) => void;
  onAddColumn: () => void;
  onDuplicateColumn: () => void;
};

const ALIGN_OPTIONS: { label: string; value: ColumnsAlignItems }[] = [
  { label: 'Top', value: 'start' },
  { label: 'Center', value: 'center' },
  { label: 'Bottom', value: 'end' },
  { label: 'Stretch', value: 'stretch' },
];

const JUSTIFY_OPTIONS: { label: string; value: RowProps['justify'] }[] = [
  { label: 'Start', value: 'start' },
  { label: 'Center', value: 'center' },
  { label: 'End', value: 'end' },
  { label: 'Space between', value: 'between' },
];

export function RowBlockToolbar({
  direction,
  justify,
  alignItems,
  gap,
  distribution,
  sticky,
  onChange,
  onAddColumn,
  onDuplicateColumn,
}: RowBlockToolbarProps) {
  return (
    <>
      <div className="flex items-center gap-0.5">
        <button
          type="button"
          aria-label="Stack horizontally"
          title="Row"
          onClick={() => {
            onChange({ direction: 'row' });
          }}
          className={cn(
            FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
            direction === 'row' && FLOATING_TOOLBAR_ACTIVE_CLASS
          )}
        >
          <Columns3 aria-hidden="true" className="h-4 w-4" />
        </button>
        <button
          type="button"
          aria-label="Stack vertically"
          title="Stack"
          onClick={() => {
            onChange({ direction: 'column' });
          }}
          className={cn(
            FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
            direction === 'column' && FLOATING_TOOLBAR_ACTIVE_CLASS
          )}
        >
          <Rows3 aria-hidden="true" className="h-4 w-4" />
        </button>
      </div>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Justify</span>
        <select
          aria-label="Row justification"
          value={justify}
          onChange={(event) => {
            onChange({ justify: event.target.value as RowProps['justify'] });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {JUSTIFY_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Align</span>
        <select
          aria-label="Row alignment"
          value={alignItems}
          onChange={(event) => {
            onChange({ alignItems: event.target.value as ColumnsAlignItems });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {ALIGN_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Gap</span>
        <input
          type="number"
          min={0}
          max={64}
          step={1}
          aria-label="Row gap in pixels"
          value={gap}
          onChange={(event) => {
            const next = Number(event.target.value);
            onChange({ gap: Number.isFinite(next) ? Math.min(64, Math.max(0, next)) : 0 });
          }}
          className={cn('w-16', FLOATING_TOOLBAR_FIELD_CLASS)}
        />
      </label>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Distribution</span>
        <select
          aria-label="Row distribution"
          value={distribution}
          onChange={(event) => {
            onChange({ distribution: event.target.value as RowDistribution });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          <option value="auto">Auto</option>
          <option value="zones">Zones</option>
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <input
          type="checkbox"
          checked={sticky}
          onChange={(event) => {
            onChange({ sticky: event.target.checked });
          }}
          className="h-3.5 w-3.5 rounded border-neutral-600 bg-neutral-800"
        />
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Sticky</span>
      </label>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <button
        type="button"
        onClick={onAddColumn}
        className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, 'text-sky-300 hover:text-sky-200')}
        title="Add a Column block"
      >
        + Column
      </button>
      <button
        type="button"
        onClick={onDuplicateColumn}
        className={cn(FLOATING_TOOLBAR_BUTTON_CLASS, 'text-neutral-300')}
        title="Duplicate the last column"
      >
        Duplicate
      </button>
    </>
  );
}
