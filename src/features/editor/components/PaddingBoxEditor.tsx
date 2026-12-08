import type { PaddingBoxMode, PaddingBoxValue } from '@/features/editor/types';
import { clampPaddingPx, normalizePaddingBox } from '@/features/editor/utils/padding-utils';
import { cn } from '@/lib/utils';

const MODE_OPTIONS: { label: string; value: PaddingBoxMode }[] = [
  { label: 'All', value: 'all' },
  { label: 'X / Y', value: 'axis' },
  { label: 'Custom', value: 'sides' },
];

export type PaddingBoxEditorTone = 'light' | 'dark';

const TONE_CLASS: Record<
  PaddingBoxEditorTone,
  {
    heading: string;
    fieldLabel: string;
    inputShell: string;
    inputText: string;
    unit: string;
    modeGroup: string;
    modeActive: string;
    modeIdle: string;
  }
> = {
  light: {
    heading: 'text-slate-700',
    fieldLabel: 'text-slate-500',
    inputShell: 'border-slate-200 bg-white focus-within:border-blue-500',
    inputText: 'text-slate-800',
    unit: 'text-slate-400',
    modeGroup: 'border-slate-200 bg-slate-100',
    modeActive: 'bg-white text-slate-900 shadow-xs',
    modeIdle: 'text-slate-500 hover:text-slate-800',
  },
  dark: {
    heading: 'text-neutral-200',
    fieldLabel: 'text-neutral-400',
    inputShell: 'border-neutral-700 bg-neutral-800 focus-within:border-violet-400',
    inputText: 'text-neutral-100',
    unit: 'text-neutral-500',
    modeGroup: 'border-neutral-700 bg-neutral-800',
    modeActive: 'bg-neutral-700 text-white',
    modeIdle: 'text-neutral-400 hover:text-neutral-100',
  },
};

type PaddingNumberInputProps = {
  label: string;
  value: number;
  tone: PaddingBoxEditorTone;
  onChange: (nextValue: number) => void;
};

function PaddingNumberInput({ label, value, tone, onChange }: PaddingNumberInputProps) {
  const classes = TONE_CLASS[tone];

  return (
    <label className="flex flex-col gap-1">
      <span className={cn('text-[11px] font-medium', classes.fieldLabel)}>{label}</span>
      <div className={cn('flex items-center rounded border px-2 py-1', classes.inputShell)}>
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
          className={cn(
            'w-full bg-transparent text-xs outline-none tabular-nums',
            classes.inputText
          )}
        />
        <span className={cn('ml-1 text-[10px]', classes.unit)}>px</span>
      </div>
    </label>
  );
}

export type PaddingBoxEditorProps = {
  value?: Partial<PaddingBoxValue> | null;
  onChange: (next: PaddingBoxValue) => void;
  label?: string;
  /** `dark` matches the floating block toolbar chrome, `light` the inspector. */
  tone?: PaddingBoxEditorTone;
};

/**
 * Reusable 4-directional padding control supporting Uniform (All), Axis (X/Y),
 * and Per-Side (Top/Right/Bottom/Left) editing. Shared by Puck's inspector field
 * and the Section/Divider block toolbars so spacing behaves identically in both
 * places, with only the colour tone differing.
 */
export function PaddingBoxEditor({
  value,
  onChange,
  label,
  tone = 'light',
}: PaddingBoxEditorProps) {
  const current = normalizePaddingBox(value);
  const classes = TONE_CLASS[tone];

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
        <span className={cn('text-xs font-medium', classes.heading)}>{label ?? 'Padding'}</span>
        <div
          role="group"
          aria-label="Padding mode"
          className={cn('inline-flex rounded-md border p-0.5', classes.modeGroup)}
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
                  isActive ? classes.modeActive : classes.modeIdle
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
          label="All sides"
          tone={tone}
          value={current.top}
          onChange={(next) => {
            onChange({ mode: 'all', top: next, right: next, bottom: next, left: next });
          }}
        />
      ) : current.mode === 'axis' ? (
        <div className="grid grid-cols-2 gap-2">
          <PaddingNumberInput
            label="Vertical (T/B)"
            tone={tone}
            value={current.top}
            onChange={(next) => {
              onChange({ ...current, mode: 'axis', top: next, bottom: next });
            }}
          />
          <PaddingNumberInput
            label="Horizontal (L/R)"
            tone={tone}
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
            tone={tone}
            value={current.top}
            onChange={(next) => {
              onChange({ ...current, mode: 'sides', top: next });
            }}
          />
          <PaddingNumberInput
            label="Right"
            tone={tone}
            value={current.right}
            onChange={(next) => {
              onChange({ ...current, mode: 'sides', right: next });
            }}
          />
          <PaddingNumberInput
            label="Bottom"
            tone={tone}
            value={current.bottom}
            onChange={(next) => {
              onChange({ ...current, mode: 'sides', bottom: next });
            }}
          />
          <PaddingNumberInput
            label="Left"
            tone={tone}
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
