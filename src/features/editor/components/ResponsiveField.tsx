import { useState } from 'react';
import type { CustomFieldRender } from '@puckeditor/core';
import { PaddingBoxEditor } from '@/features/editor/components/PaddingBoxEditor';
import type {
  ResponsiveBreakpoint,
  ResponsiveBreakpointOverride,
  ResponsiveProps,
  TextAlign,
} from '@/features/editor/types';
import { cn } from '@/lib/utils';

export type ResponsiveFieldCapabilities = {
  hide?: boolean;
  columns?: boolean;
  direction?: boolean;
  justify?: boolean;
  gap?: boolean;
  align?: boolean;
  widthPercent?: boolean;
  paddingBox?: boolean;
};

export type ResponsiveTab = 'desktop' | ResponsiveBreakpoint;

const TAB_ITEMS: { id: ResponsiveTab; label: string }[] = [
  { id: 'desktop', label: 'Desktop' },
  { id: 'tablet', label: 'Tablet' },
  { id: 'mobile', label: 'Mobile' },
];

const COLUMN_VALUES = new Set(['1', '2', '3', '4', '5']);
const DIRECTION_VALUES = new Set(['row', 'column']);
const JUSTIFY_VALUES = new Set(['start', 'center', 'end', 'between']);
const ALIGN_VALUES = new Set(['left', 'center', 'right']);

function clampGap(value: number): number {
  return Math.min(64, Math.max(0, Math.round(value)));
}

function clampWidthPercent(value: number): number {
  return Math.min(100, Math.max(10, Math.round(value)));
}

/**
 * Removes unset or default fields from a single breakpoint override.
 * Returns `undefined` when no active overrides remain.
 */
export function pruneBreakpointOverride(
  override?: ResponsiveBreakpointOverride
): ResponsiveBreakpointOverride | undefined {
  if (!override) return undefined;

  const next: ResponsiveBreakpointOverride = {};
  if (override.hidden === true) next.hidden = true;
  if (override.columns !== undefined) next.columns = override.columns;
  if (override.direction !== undefined) next.direction = override.direction;
  if (override.justify !== undefined) next.justify = override.justify;
  if (override.gap !== undefined && Number.isFinite(override.gap)) {
    next.gap = clampGap(override.gap);
  }
  if (override.align !== undefined) next.align = override.align;
  if (override.widthPercent !== undefined && Number.isFinite(override.widthPercent)) {
    next.widthPercent = clampWidthPercent(override.widthPercent);
  }
  if (override.paddingBox !== undefined) next.paddingBox = override.paddingBox;

  return Object.keys(next).length > 0 ? next : undefined;
}

/**
 * Prunes empty breakpoint objects and returns `undefined` when neither tablet
 * nor mobile has any overrides left.
 */
export function pruneResponsiveProps(next: ResponsiveProps): ResponsiveProps | undefined {
  const tablet = pruneBreakpointOverride(next.tablet);
  const mobile = pruneBreakpointOverride(next.mobile);
  if (!tablet && !mobile) return undefined;
  return {
    ...(tablet ? { tablet } : {}),
    ...(mobile ? { mobile } : {}),
  };
}

export function hasBreakpointOverride(override?: ResponsiveBreakpointOverride): boolean {
  return pruneBreakpointOverride(override) !== undefined;
}

export type ResponsiveEditorProps = {
  value?: ResponsiveProps;
  onChange: (next: ResponsiveProps | undefined) => void;
  capabilities: ResponsiveFieldCapabilities;
  defaultTab?: ResponsiveTab;
};

/**
 * Guardrailed Desktop | Tablet | Mobile inspector control for responsive block
 * overrides. Desktop explains that base Layout & Flow settings apply; Tablet and
 * Mobile expose only the capabilities relevant to the current block.
 */
export function ResponsiveEditor({
  value,
  onChange,
  capabilities,
  defaultTab = 'desktop',
}: ResponsiveEditorProps) {
  const [activeTab, setActiveTab] = useState<ResponsiveTab>(defaultTab);

  const updateBreakpoint = (
    bp: ResponsiveBreakpoint,
    patch: Partial<ResponsiveBreakpointOverride>
  ) => {
    const current = value?.[bp] ?? {};
    const merged: ResponsiveBreakpointOverride = { ...current, ...patch };
    const next: ResponsiveProps = {
      ...value,
      [bp]: merged,
    };
    onChange(pruneResponsiveProps(next));
  };

  const resetBreakpoint = (bp: ResponsiveBreakpoint) => {
    if (!value) return;
    const next: ResponsiveProps =
      bp === 'tablet' ? { mobile: value.mobile } : { tablet: value.tablet };
    onChange(pruneResponsiveProps(next));
  };

  const activeBreakpoint: ResponsiveBreakpoint | null =
    activeTab === 'tablet' || activeTab === 'mobile' ? activeTab : null;
  const activeOverride = activeBreakpoint ? value?.[activeBreakpoint] : undefined;
  const activeHasOverrides = hasBreakpointOverride(activeOverride);
  const breakpointLabel = activeBreakpoint === 'tablet' ? 'Tablet' : 'Mobile';

  return (
    <div className="flex flex-col gap-3">
      <div
        role="tablist"
        aria-label="Responsive breakpoint"
        className="grid grid-cols-3 rounded-md border border-slate-200 bg-slate-100 p-0.5"
      >
        {TAB_ITEMS.map((tab) => {
          const isSelected = activeTab === tab.id;
          const hasDot =
            (tab.id === 'tablet' && hasBreakpointOverride(value?.tablet)) ||
            (tab.id === 'mobile' && hasBreakpointOverride(value?.mobile));

          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => {
                setActiveTab(tab.id);
              }}
              className={cn(
                'flex items-center justify-center gap-1.5 rounded px-2 py-1 text-xs font-medium transition-colors',
                isSelected
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-500 hover:text-slate-800'
              )}
            >
              <span>{tab.label}</span>
              {hasDot && (
                <span
                  aria-label={`${tab.label} has overrides`}
                  className="h-1.5 w-1.5 rounded-full bg-blue-500"
                />
              )}
            </button>
          );
        })}
      </div>

      {activeBreakpoint === null ? (
        <p className="rounded-md border border-slate-200 bg-slate-50 px-2.5 py-2 text-xs leading-relaxed text-slate-600">
          Desktop uses the main Layout and Flow settings above. Select Tablet or Mobile to customize
          smaller screens.
        </p>
      ) : (
        <div className="flex flex-col gap-2.5">
          {capabilities.hide && (
            <label className="flex cursor-pointer items-center justify-between rounded-md border border-slate-200 bg-white px-2.5 py-1.5">
              <span className="text-xs font-medium text-slate-700">Hide on {breakpointLabel}</span>
              <input
                type="checkbox"
                checked={activeOverride?.hidden === true}
                onChange={(e) => {
                  updateBreakpoint(activeBreakpoint, {
                    hidden: e.target.checked ? true : undefined,
                  });
                }}
                className="h-3.5 w-3.5 rounded border-slate-300 text-blue-600 focus:ring-blue-500"
              />
            </label>
          )}

          {capabilities.columns && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">Columns</span>
              <select
                value={activeOverride?.columns !== undefined ? String(activeOverride.columns) : ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  const columns = COLUMN_VALUES.has(raw)
                    ? (Number(raw) as 1 | 2 | 3 | 4 | 5)
                    : undefined;
                  updateBreakpoint(activeBreakpoint, { columns });
                }}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
              >
                <option value="">Inherit (auto)</option>
                <option value="1">1</option>
                <option value="2">2</option>
                <option value="3">3</option>
                <option value="4">4</option>
                <option value="5">5</option>
              </select>
            </label>
          )}

          {capabilities.direction && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">Direction</span>
              <select
                value={activeOverride?.direction ?? ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  const direction = DIRECTION_VALUES.has(raw)
                    ? (raw as 'row' | 'column')
                    : undefined;
                  updateBreakpoint(activeBreakpoint, { direction });
                }}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
              >
                <option value="">Inherit</option>
                <option value="row">Row (side by side)</option>
                <option value="column">Column (stacked)</option>
              </select>
            </label>
          )}

          {capabilities.justify && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">Justify</span>
              <select
                value={activeOverride?.justify ?? ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  const justify = JUSTIFY_VALUES.has(raw)
                    ? (raw as 'start' | 'center' | 'end' | 'between')
                    : undefined;
                  updateBreakpoint(activeBreakpoint, { justify });
                }}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
              >
                <option value="">Inherit</option>
                <option value="start">Start</option>
                <option value="center">Center</option>
                <option value="end">End</option>
                <option value="between">Space between</option>
              </select>
            </label>
          )}

          {capabilities.gap && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">Gap</span>
              <div className="flex items-center rounded border border-slate-200 bg-white px-2 py-1 focus-within:border-blue-500">
                <input
                  type="number"
                  min={0}
                  max={64}
                  step={1}
                  placeholder="Inherit"
                  value={activeOverride?.gap ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (raw === '') {
                      updateBreakpoint(activeBreakpoint, { gap: undefined });
                      return;
                    }
                    const parsed = Number(raw);
                    if (Number.isFinite(parsed)) {
                      updateBreakpoint(activeBreakpoint, { gap: clampGap(parsed) });
                    }
                  }}
                  className="w-full bg-transparent text-xs text-slate-800 outline-none tabular-nums placeholder:text-slate-400"
                />
                <span className="ml-1 text-[10px] text-slate-400">px</span>
              </div>
            </label>
          )}

          {capabilities.align && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">Alignment</span>
              <select
                value={activeOverride?.align ?? ''}
                onChange={(e) => {
                  const raw = e.target.value;
                  const align = ALIGN_VALUES.has(raw) ? (raw as TextAlign) : undefined;
                  updateBreakpoint(activeBreakpoint, { align });
                }}
                className="rounded border border-slate-200 bg-white px-2 py-1 text-xs text-slate-800 outline-none focus:border-blue-500"
              >
                <option value="">Inherit</option>
                <option value="left">Left</option>
                <option value="center">Center</option>
                <option value="right">Right</option>
              </select>
            </label>
          )}

          {capabilities.widthPercent && (
            <label className="flex flex-col gap-1">
              <span className="text-[11px] font-medium text-slate-500">Width</span>
              <div className="flex items-center rounded border border-slate-200 bg-white px-2 py-1 focus-within:border-blue-500">
                <input
                  type="number"
                  min={10}
                  max={100}
                  step={1}
                  placeholder="Inherit"
                  value={activeOverride?.widthPercent ?? ''}
                  onChange={(e) => {
                    const raw = e.target.value.trim();
                    if (raw === '') {
                      updateBreakpoint(activeBreakpoint, { widthPercent: undefined });
                      return;
                    }
                    const parsed = Number(raw);
                    if (Number.isFinite(parsed)) {
                      updateBreakpoint(activeBreakpoint, {
                        widthPercent: clampWidthPercent(parsed),
                      });
                    }
                  }}
                  className="w-full bg-transparent text-xs text-slate-800 outline-none tabular-nums placeholder:text-slate-400"
                />
                <span className="ml-1 text-[10px] text-slate-400">%</span>
              </div>
            </label>
          )}

          {capabilities.paddingBox && (
            <PaddingBoxEditor
              label="Padding"
              value={activeOverride?.paddingBox}
              onChange={(paddingBox) => {
                updateBreakpoint(activeBreakpoint, { paddingBox });
              }}
              tone="light"
            />
          )}

          {activeHasOverrides && (
            <button
              type="button"
              onClick={() => {
                resetBreakpoint(activeBreakpoint);
              }}
              className="self-start rounded border border-slate-200 bg-slate-50 px-2 py-1 text-[11px] font-medium text-slate-600 transition-colors hover:bg-slate-100 hover:text-slate-900"
            >
              Reset {breakpointLabel}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

/**
 * Creates a Puck CustomField renderer bound to a block's supported responsive
 * capabilities.
 */
export function createResponsiveFieldRenderer(
  capabilities: ResponsiveFieldCapabilities
): CustomFieldRender<ResponsiveProps | undefined> {
  return function ResponsiveField({ value, onChange }) {
    return <ResponsiveEditor value={value} onChange={onChange} capabilities={capabilities} />;
  };
}
