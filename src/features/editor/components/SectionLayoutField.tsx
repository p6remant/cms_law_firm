import { createUsePuck, useGetPuck } from '@puckeditor/core';

const usePuckSelector = createUsePuck();
import { PaddingBoxEditor } from '@/features/editor/components/PaddingBoxEditor';
import type {
  LayoutFieldProps,
  PaddingBoxValue,
  SectionHeightMode,
  SectionWidthMode,
} from '@/features/editor/types';
import {
  MAX_BLOCK_HEIGHT_PX,
  MAX_BLOCK_WIDTH_PERCENT,
  MIN_BLOCK_HEIGHT_PX,
  MIN_BLOCK_WIDTH_PERCENT,
  clampMinHeightPx,
  clampWidthPercent,
} from '@/features/editor/utils/layout-utils';
import { withoutMinHeight } from '@/features/editor/utils/resize-aspect-utils';
import {
  DEFAULT_SECTION_MIN_HEIGHT_PX,
  SECTION_HEIGHT_MODE_OPTIONS,
  resolveSectionHeightMode,
} from '@/features/editor/utils/section-utils';
import { cn } from '@/lib/utils';

type LayoutControlItem = {
  type: string;
  props: {
    id: string;
    widthMode?: SectionWidthMode;
    heightMode?: SectionHeightMode;
    layout?: Partial<LayoutFieldProps>;
  } & Record<string, unknown>;
};

const LABEL_CLASS = 'mb-1 block text-[11px] font-medium text-slate-600';

const INPUT_CLASS =
  'w-full rounded-md border border-slate-300 bg-white px-2 py-1.5 text-xs text-slate-800 shadow-xs transition-colors hover:border-slate-400 focus:border-slate-500 focus:outline-none disabled:cursor-not-allowed disabled:bg-slate-100 disabled:text-slate-500';

const WIDTH_MODES: { label: string; value: SectionWidthMode }[] = [
  { label: 'Full width', value: 'fill' },
  { label: 'Fit to content', value: 'fit' },
];

/**
 * The Section/Navbar "Layout" group.
 *
 * Puck's object field always renders its own label, which would nest a second
 * "Layout" heading inside this group, so the three layout props are edited here
 * instead and written back as one patch. Width comes from the resize handles,
 * height stays a minimum, and the height mode seeds or clears that pixel height
 * so the select never contradicts what is stored.
 */
export function SectionLayoutField() {
  const selectedItem = usePuckSelector((state) => state.selectedItem);
  const getPuck = useGetPuck();

  const item = selectedItem as LayoutControlItem | null;
  const layout = item?.props.layout;
  const widthMode: SectionWidthMode = item?.props.widthMode === 'fit' ? 'fit' : 'fill';
  const heightMode = resolveSectionHeightMode(item?.props.heightMode, layout);
  const widthPercent = clampWidthPercent(layout?.widthPercent);
  const minHeightPx = clampMinHeightPx(layout?.minHeightPx);

  const update = (patch: Record<string, unknown>) => {
    const puck = getPuck();
    const live = puck.selectedItem as LayoutControlItem | null;
    if (!live) return;

    const selector = puck.getSelectorForId(live.props.id);
    if (!selector) return;

    puck.dispatch({
      type: 'replace',
      destinationIndex: selector.index,
      destinationZone: selector.zone,
      data: { ...live, props: { ...live.props, ...patch } },
      recordHistory: true,
    });
  };

  const updateLayout = (patch: Partial<LayoutFieldProps>) => {
    update({ layout: { ...layout, ...patch } });
  };

  const setHeightMode = (next: SectionHeightMode) => {
    if (next === 'custom') {
      update({
        heightMode: next,
        layout: {
          ...layout,
          minHeightPx: minHeightPx > 0 ? minHeightPx : DEFAULT_SECTION_MIN_HEIGHT_PX,
        },
      });
      return;
    }

    update({ heightMode: next, layout: withoutMinHeight(layout) ?? {} });
  };

  return (
    <div className="space-y-3">
      <div>
        <span className={LABEL_CLASS}>Width</span>
        <div
          role="group"
          aria-label="Width"
          className="flex items-center gap-1 rounded-md border border-slate-200 bg-slate-100 p-0.5"
        >
          {WIDTH_MODES.map((option) => {
            const isActive = widthMode === option.value;

            return (
              <button
                key={option.value}
                type="button"
                aria-pressed={isActive}
                onClick={() => {
                  // Hugging only applies at full width, so picking "Fit to
                  // content" clears any width left over from a resize.
                  if (option.value === 'fit') {
                    update({ widthMode: 'fit', layout: { ...layout, widthPercent: 100 } });
                    return;
                  }

                  update({ widthMode: option.value });
                }}
                className={cn(
                  'flex-1 rounded px-2 py-1 text-[11px] font-medium transition-colors',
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

      <label className="block">
        <span className={LABEL_CLASS}>Width (%)</span>
        <input
          type="number"
          inputMode="numeric"
          min={MIN_BLOCK_WIDTH_PERCENT}
          max={MAX_BLOCK_WIDTH_PERCENT}
          step={1}
          value={widthPercent}
          onChange={(event) => {
            const next = Number.parseInt(event.target.value, 10);
            updateLayout({ widthPercent: clampWidthPercent(Number.isNaN(next) ? 100 : next) });
          }}
          className={INPUT_CLASS}
        />
      </label>

      <label className="block">
        <span className={LABEL_CLASS}>Height</span>
        <select
          aria-label="Height mode"
          value={heightMode}
          onChange={(event) => {
            setHeightMode(event.target.value as SectionHeightMode);
          }}
          className={INPUT_CLASS}
        >
          {SECTION_HEIGHT_MODE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="block">
        <span className={LABEL_CLASS}>Height (px)</span>
        <input
          type="number"
          inputMode="numeric"
          min={MIN_BLOCK_HEIGHT_PX}
          max={MAX_BLOCK_HEIGHT_PX}
          step={10}
          value={minHeightPx > 0 ? minHeightPx : ''}
          disabled={heightMode === 'fill'}
          placeholder={heightMode === 'fill' ? 'Fills the screen' : 'Auto'}
          onChange={(event) => {
            const next = Number.parseInt(event.target.value, 10);
            updateLayout({
              minHeightPx: Number.isNaN(next) ? 0 : clampMinHeightPx(next),
            });
          }}
          className={INPUT_CLASS}
        />
      </label>

      <PaddingBoxEditor
        label="Padding"
        value={layout?.paddingBox}
        tone="light"
        onChange={(next: PaddingBoxValue) => {
          updateLayout({ paddingBox: next });
        }}
      />
    </div>
  );
}
