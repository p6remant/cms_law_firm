import { useId, useState } from 'react';
import { SlidersHorizontal, X } from 'lucide-react';
import { ColorSwatchPopover } from '@/features/editor/components/ColorSwatchPopover';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { PaddingBoxEditor } from '@/features/editor/components/PaddingBoxEditor';
import { SURFACE_SWATCHES } from '@/features/editor/config/color-swatches';
import type { DividerStyle, LayoutFieldProps } from '@/features/editor/types';
import {
  DIVIDER_STYLE_OPTIONS,
  MAX_DIVIDER_THICKNESS_PX,
  MIN_DIVIDER_THICKNESS_PX,
  clampDividerThickness,
  normalizeDividerStyle,
} from '@/features/editor/utils/divider-utils';
import { cn } from '@/lib/utils';

const POPOVER_CLASS =
  'absolute top-[calc(100%+4px)] left-0 z-50 w-[280px] rounded-md border border-neutral-700 bg-neutral-900 p-3 shadow-xl group-data-[placement=below]:top-auto group-data-[placement=below]:bottom-9';

export type DividerBlockToolbarProps = {
  style: DividerStyle;
  thicknessPx: number;
  color: string;
  layout?: Partial<LayoutFieldProps>;
  onChange: (patch: Record<string, unknown>) => void;
};

type OpenPopover = 'color' | 'spacing' | null;

/**
 * Canvas toolbar for the Divider block: stroke style, weight, colour and the
 * vertical spacing around the rule. There is deliberately no background colour —
 * a filled box is an empty Section, not a divider.
 */
export function DividerBlockToolbar({
  style,
  thicknessPx,
  color,
  layout,
  onChange,
}: DividerBlockToolbarProps) {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const spacingId = useId();

  const togglePopover = (next: Exclude<OpenPopover, null>) => {
    setOpenPopover((current) => (current === next ? null : next));
  };

  const setPadding = (nextPadding: NonNullable<LayoutFieldProps['paddingBox']>) => {
    onChange({ layout: { ...layout, paddingBox: nextPadding } });
  };

  return (
    <>
      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Style</span>
        <select
          aria-label="Divider style"
          value={normalizeDividerStyle(style)}
          onChange={(event) => {
            onChange({ style: event.target.value });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {DIVIDER_STYLE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Weight</span>
        <div className="flex items-center gap-1">
          <input
            type="number"
            min={MIN_DIVIDER_THICKNESS_PX}
            max={MAX_DIVIDER_THICKNESS_PX}
            step={1}
            aria-label="Divider thickness in pixels"
            value={thicknessPx}
            onChange={(event) => {
              const next = Number(event.target.value);
              onChange({ thicknessPx: clampDividerThickness(Number.isNaN(next) ? 1 : next) });
            }}
            className={cn(FLOATING_TOOLBAR_FIELD_CLASS, 'w-14 tabular-nums')}
          />
          <span className="text-[10px] text-neutral-500">px</span>
        </div>
      </label>

      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <ColorSwatchPopover
        label="Colour"
        value={color}
        swatches={SURFACE_SWATCHES}
        allowNone
        noneLabel="Theme"
        isOpen={openPopover === 'color'}
        onToggle={() => {
          togglePopover('color');
        }}
        onChange={(next) => {
          onChange({ color: next });
        }}
      />

      <div className="relative">
        <button
          type="button"
          aria-label="Divider spacing"
          aria-haspopup="dialog"
          aria-expanded={openPopover === 'spacing'}
          title="Spacing around the divider"
          onClick={() => {
            togglePopover('spacing');
          }}
          className={cn(
            FLOATING_TOOLBAR_BUTTON_CLASS,
            openPopover === 'spacing' && FLOATING_TOOLBAR_ACTIVE_CLASS
          )}
        >
          <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">Spacing</span>
        </button>

        {openPopover === 'spacing' ? (
          <div role="dialog" aria-label="Divider spacing" className={POPOVER_CLASS}>
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium text-neutral-100">Spacing</h3>
              <button
                type="button"
                aria-label="Close spacing editor"
                onClick={() => {
                  setOpenPopover(null);
                }}
                className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
              >
                <X aria-hidden="true" className="h-4 w-4" />
              </button>
            </div>

            <div id={spacingId} className="mt-3">
              <PaddingBoxEditor
                label="Space around"
                tone="dark"
                value={layout?.paddingBox}
                onChange={setPadding}
              />
            </div>

            <p className="mt-2 text-[11px] leading-relaxed text-neutral-500">
              Vertical padding is the gap between the rule and the blocks around it.
            </p>
          </div>
        ) : null}
      </div>
    </>
  );
}
