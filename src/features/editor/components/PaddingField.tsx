import type { CustomFieldRender } from '@puckeditor/core';
import type { PaddingBoxMode, PaddingBoxValue } from '@/features/editor/types';
import { cn } from '@/lib/utils';

const MODE_OPTIONS: { label: string; value: PaddingBoxMode }[] = [
  { label: 'All', value: 'all' },
  { label: 'X / Y', value: 'axis' },
  { label: 'Custom', value: 'sides' },
];

function clampPaddingPx(value: number): number {
  if (!Number.isFinite(value) || value < 0) return 0;
  return Math.min(256, Math.round(value));
}

function normalizePaddingBox(value?: Partial<PaddingBoxValue> | null): PaddingBoxValue {
  const mode: PaddingBoxMode =
    value?.mode === 'axis' || value?.mode === 'sides' || value?.mode === 'all' ? value.mode : 'all';

  return {
    mode,
    top: clampPaddingPx(value?.top ?? 0),
    right: clampPaddingPx(value?.right ?? 0),
    bottom: clampPaddingPx(value?.bottom ?? 0),
    left: clampPaddingPx(value?.left ?? 0),
  };
}

type PaddingNumberInputProps = {
  label: string;
  value: number;
  onChange: (nextValue: number) => void;
};

function PaddingNumberInput({ label, value, onChange }: PaddingNumberInputProps) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-[11px] font-medium text-slate-500">{label}</span>
      <div className="flex items-center rounded border border-slate-200 bg-white px-2 py-1 focus-within:border-blue-500">
        <input
          type="number"
          min={0}
          max={256}
          step={1}
          value={value}
          onChange={(e) => {
            const parsed = Number(e.target.value);
            onChange(clampPaddingPx(Number.isNaN(parsed) ? 0 : parsed));
          }}
          className="w-full bg-transparent text-xs text-slate-800 outline-none tabular-nums"
        />
        <span className="ml-1 text-[10px] text-slate-400">px</span>
      </div>
    </label>
  );
}

/**
 * Reusable 4-directional padding control supporting Uniform (All), Axis (X/Y),
 * and Per-Side (Top/Right/Bottom/Left) editing inside Puck's inspector.
 */
export function PaddingField({
  field,
  value,
  onChange,
}: Parameters<CustomFieldRender<PaddingBoxValue | undefined>>[0]) {
  const current = normalizePaddingBox(value);

  const handleModeChange = (mode: PaddingBoxMode) => {
    if (mode === current.mode) return;

    if (mode === 'all') {
      const uniform = current.top;
      onChange({ mode, top: uniform, right: uniform, bottom: uniform, left: uniform });
      return;
    }

    if (mode === 'axis') {
      onChange({
        mode,
        top: current.top,
        bottom: current.top,
        left: current.left,
        right: current.left,
      });
      return;
    }

    onChange({ ...current, mode });
  };

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-slate-700">{field.label ?? 'Padding'}</span>
        <div
          role="group"
          aria-label="Padding mode"
          className="inline-flex rounded-md border border-slate-200 bg-slate-100 p-0.5"
        >
          {MODE_OPTIONS.map((option) => {
            const isActive = current.mode === option.value;
            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  handleModeChange(option.value);
                }}
                className={cn(
                  'rounded px-2 py-0.5 text-[11px] font-medium transition-colors',
                  isActive
                    ? 'bg-white text-slate-900 shadow-xs'
                    : 'text-slate-500 hover:text-slate-800'
                )}
              >
                {option.label}
              </button>
            );
          })}
        </div>
      </div>

      {current.mode === 'all' ? (
        <PaddingNumberInput
          label="All Sides"
          value={current.top}
          onChange={(next) => {
            onChange({ mode: 'all', top: next, right: next, bottom: next, left: next });
          }}
        />
      ) : current.mode === 'axis' ? (
        <div className="grid grid-cols-2 gap-2">
          <PaddingNumberInput
            label="Vertical (T/B)"
            value={current.top}
            onChange={(next) => {
              onChange({ ...current, mode: 'axis', top: next, bottom: next });
            }}
          />
          <PaddingNumberInput
            label="Horizontal (L/R)"
            value={current.left}
            onChange={(next) => {
              onChange({ ...current, mode: 'axis', left: next, right: next });
            }}
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-2">
          <PaddingNumberInput
            label="Top"
            value={current.top}
            onChange={(next) => {
              onChange({ ...current, mode: 'sides', top: next });
            }}
          />
          <PaddingNumberInput
            label="Right"
            value={current.right}
            onChange={(next) => {
              onChange({ ...current, mode: 'sides', right: next });
            }}
          />
          <PaddingNumberInput
            label="Bottom"
            value={current.bottom}
            onChange={(next) => {
              onChange({ ...current, mode: 'sides', bottom: next });
            }}
          />
          <PaddingNumberInput
            label="Left"
            value={current.left}
            onChange={(next) => {
              onChange({ ...current, mode: 'sides', left: next });
            }}
          />
        </div>
      )}
    </div>
  );
}
