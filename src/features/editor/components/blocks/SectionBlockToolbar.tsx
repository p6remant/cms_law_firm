import { useId, useState } from 'react';
import { useGetPuck, usePuck } from '@puckeditor/core';
import { Anchor, SlidersHorizontal, X } from 'lucide-react';
import { ColorSwatchPopover } from '@/features/editor/components/ColorSwatchPopover';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
  FLOATING_TOOLBAR_SUBMIT_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { PaddingBoxEditor } from '@/features/editor/components/PaddingBoxEditor';
import { SURFACE_SWATCHES } from '@/features/editor/config/color-swatches';
import { useAnchorIdConflict } from '@/features/editor/hooks/useAnchorIdConflict';
import type {
  LayoutFieldProps,
  SectionBackground,
  SectionBorderStyle,
  SectionHeightMode,
} from '@/features/editor/types';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import { normalizeColorToHex } from '@/features/editor/utils/inline-toolbar-utils';
import { clampMinHeightPx } from '@/features/editor/utils/layout-utils';
import { withoutMinHeight } from '@/features/editor/utils/resize-aspect-utils';
import {
  DEFAULT_SECTION_MIN_HEIGHT_PX,
  MAX_SECTION_BORDER_RADIUS,
  MAX_SECTION_BORDER_WIDTH,
  SECTION_BORDER_STYLE_OPTIONS,
  SECTION_HEIGHT_MODE_OPTIONS,
  clampSectionBorderRadius,
  clampSectionBorderWidth,
  normalizeSectionBorderStyle,
  resolveSectionBackgroundFromHex,
  resolveSectionBackgroundHex,
  resolveSectionHeightMode,
} from '@/features/editor/utils/section-utils';
import { cn } from '@/lib/utils';

const POPOVER_CLASS =
  'absolute top-[calc(100%+4px)] left-0 z-50 w-[300px] rounded-md border border-neutral-700 bg-neutral-900 p-3 shadow-xl group-data-[placement=below]:top-auto group-data-[placement=below]:bottom-9';
const POPOVER_LABEL_CLASS = 'block text-xs font-medium text-neutral-200';
const POPOVER_GROUP_LABEL_CLASS = 'text-[11px] font-semibold tracking-wide text-neutral-500';
const POPOVER_HINT_CLASS = 'mt-1.5 text-[11px] leading-relaxed text-neutral-500';

export type SectionBlockToolbarProps = {
  componentId: string;
  anchorId: string;
  background: SectionBackground;
  backgroundColor: string;
  borderWidth: number;
  borderStyle: SectionBorderStyle;
  borderColor: string;
  borderRadius: number;
  heightMode: SectionHeightMode;
  layout?: Partial<LayoutFieldProps>;
  onChange: (patch: Record<string, unknown>) => void;
};

type OpenPopover = 'anchor' | 'background' | 'style' | null;

/**
 * Canvas toolbar for the Section block: anchor, background, spacing/border/radius
 * and height, plus the duplicate/delete actions added by `FloatingBlockToolbar`.
 *
 * Height is always a minimum. `fill` uses the small-viewport unit and ignores a
 * stored pixel height; anything else keeps `layout.minHeightPx`, so dragging the
 * block's bottom handle behaves as a custom height without extra state.
 */
export function SectionBlockToolbar({
  componentId,
  anchorId,
  background,
  backgroundColor,
  borderWidth,
  borderStyle,
  borderColor,
  borderRadius,
  heightMode,
  layout,
  onChange,
}: SectionBlockToolbarProps) {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const [anchorDraft, setAnchorDraft] = useState('');
  const anchorInputId = useId();
  const getPuck = useGetPuck();
  const { appState } = usePuck();
  const isStylePanelActive = appState.ui.rightSideBarVisible && appState.ui.fieldTab === 'Style';

  const sanitizedAnchor = sanitizeAnchorId(anchorId);
  const sanitizedDraft = sanitizeAnchorId(anchorDraft);
  const savedConflict = useAnchorIdConflict(componentId, sanitizedAnchor);
  const draftConflict = useAnchorIdConflict(componentId, sanitizedDraft);
  const activeHeightMode = resolveSectionHeightMode(heightMode, layout);

  const togglePopover = (next: Exclude<OpenPopover, null>) => {
    const nextOpen = openPopover === next ? null : next;
    setOpenPopover(nextOpen);

    if (nextOpen === 'anchor') {
      setAnchorDraft(anchorId);
    }
  };

  const closePopover = () => {
    setOpenPopover(null);
  };

  const applyAnchor = () => {
    onChange({ anchorId: sanitizedDraft });
    closePopover();
  };

  const removeAnchor = () => {
    onChange({ anchorId: '' });
    closePopover();
  };

  const setHeightMode = (next: SectionHeightMode) => {
    if (next === 'auto') {
      onChange({ heightMode: 'auto', layout: withoutMinHeight(layout) ?? {} });
      return;
    }

    if (next === 'fill') {
      onChange({ heightMode: 'fill', layout: withoutMinHeight(layout) ?? {} });
      return;
    }

    const current = clampMinHeightPx(layout?.minHeightPx);
    onChange({
      heightMode: 'custom',
      layout: {
        ...layout,
        minHeightPx: current > 0 ? current : DEFAULT_SECTION_MIN_HEIGHT_PX,
      },
    });
  };

  const setPadding = (nextPadding: NonNullable<LayoutFieldProps['paddingBox']>) => {
    onChange({ layout: { ...layout, paddingBox: nextPadding } });
  };

  const anchorControl = (
    <div className="relative">
      <button
        type="button"
        aria-label={sanitizedAnchor ? `Section anchor #${sanitizedAnchor}` : 'Set section anchor'}
        title="Section anchor"
        aria-haspopup="dialog"
        aria-expanded={openPopover === 'anchor'}
        onClick={() => {
          togglePopover('anchor');
        }}
        className={cn(
          FLOATING_TOOLBAR_BUTTON_CLASS,
          'relative',
          (sanitizedAnchor.length > 0 || openPopover === 'anchor') && FLOATING_TOOLBAR_ACTIVE_CLASS
        )}
      >
        <Anchor aria-hidden="true" className="h-3.5 w-3.5" />
        <span className="font-mono">{sanitizedAnchor ? `#${sanitizedAnchor}` : 'Anchor'}</span>
        {savedConflict.isDuplicate ? (
          <span
            aria-hidden="true"
            title="Another block already uses this anchor"
            className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-amber-400"
          />
        ) : null}
      </button>

      {openPopover === 'anchor' ? (
        <div role="dialog" aria-label="Section anchor" className={POPOVER_CLASS}>
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-neutral-100">Anchor</h3>
            <button
              type="button"
              aria-label="Close anchor editor"
              onClick={closePopover}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <label htmlFor={anchorInputId} className={cn('mt-3', POPOVER_LABEL_CLASS)}>
            Anchor ID
          </label>
          <input
            id={anchorInputId}
            type="text"
            autoFocus
            value={anchorDraft}
            onChange={(event) => {
              setAnchorDraft(event.target.value);
            }}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault();
                applyAnchor();
              }
            }}
            placeholder="eg. pricing"
            className={cn('mt-1.5 w-full', FLOATING_TOOLBAR_FIELD_CLASS)}
          />

          <p className={POPOVER_HINT_CLASS}>
            Links to this section use{' '}
            <span className="font-mono text-neutral-300">#{sanitizedDraft || 'anchor'}</span>.
          </p>

          {draftConflict.isDuplicate ? (
            <p className="mt-2 rounded border border-amber-500/40 bg-amber-500/10 px-2 py-1.5 text-[11px] leading-relaxed text-amber-200">
              <span className="font-semibold">#{sanitizedDraft}</span> is already used by another
              block. Links will jump to the first one on the page.
            </p>
          ) : null}

          <div className="mt-3 flex items-center justify-between gap-2">
            {sanitizedAnchor ? (
              <button
                type="button"
                onClick={removeAnchor}
                className="inline-flex h-8 items-center rounded px-2 text-xs font-medium text-neutral-400 transition hover:bg-neutral-800 hover:text-red-300"
              >
                Remove
              </button>
            ) : (
              <span />
            )}
            <button
              type="button"
              disabled={!sanitizedDraft}
              onClick={applyAnchor}
              className={FLOATING_TOOLBAR_SUBMIT_CLASS}
            >
              Save
            </button>
          </div>
        </div>
      ) : null}
    </div>
  );

  const backgroundControl = (
    <ColorSwatchPopover
      label="Background"
      value={resolveSectionBackgroundHex(background, backgroundColor)}
      swatches={SURFACE_SWATCHES}
      allowNone
      isOpen={openPopover === 'background'}
      onToggle={() => {
        togglePopover('background');
      }}
      onChange={(hex) => {
        const preset = resolveSectionBackgroundFromHex(hex);
        if (preset === 'custom') {
          onChange({ background: 'custom', backgroundColor: hex });
          return;
        }
        onChange({ background: preset, backgroundColor: '' });
      }}
    />
  );

  const styleControl = (
    <div className="relative">
      <button
        type="button"
        aria-label="Open section style panel"
        title="Open the Style panel"
        onClick={() => {
          const live = getPuck();
          const selector = live.getSelectorForId(componentId);
          if (!selector) return;
          live.dispatch({
            type: 'setUi',
            ui: {
              itemSelector: selector,
              rightSideBarVisible: true,
              fieldTab: 'Style',
            },
            recordHistory: false,
          });
        }}
        className={cn(
          FLOATING_TOOLBAR_BUTTON_CLASS,
          isStylePanelActive && FLOATING_TOOLBAR_ACTIVE_CLASS
        )}
      >
        <SlidersHorizontal aria-hidden="true" className="h-3.5 w-3.5" />
        <span className="hidden sm:inline">Style</span>
      </button>

      {openPopover === 'style' ? (
        <div
          role="dialog"
          aria-label="Section style"
          className={cn(POPOVER_CLASS, 'max-h-[min(70vh,560px)] overflow-y-auto')}
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-neutral-100">Section style</h3>
            <button
              type="button"
              aria-label="Close style editor"
              onClick={closePopover}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
            >
              <X aria-hidden="true" className="h-4 w-4" />
            </button>
          </div>

          <div className="mt-3">
            <PaddingBoxEditor
              label="Spacing"
              tone="dark"
              value={layout?.paddingBox}
              onChange={setPadding}
            />
          </div>

          <div className="mt-4 border-t border-neutral-800 pt-3">
            <span className={POPOVER_GROUP_LABEL_CLASS}>Border</span>

            <div className="mt-2 grid grid-cols-2 gap-2">
              <label className="block">
                <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Width</span>
                <div className="mt-1.5 flex items-center gap-1">
                  <input
                    type="number"
                    min={0}
                    max={MAX_SECTION_BORDER_WIDTH}
                    step={1}
                    aria-label="Border width in pixels"
                    value={borderWidth}
                    onChange={(event) => {
                      const next = Number(event.target.value);
                      onChange({
                        borderWidth: clampSectionBorderWidth(Number.isNaN(next) ? 0 : next),
                      });
                    }}
                    className={cn(FLOATING_TOOLBAR_FIELD_CLASS, 'w-full')}
                  />
                  <span className="text-[10px] text-neutral-500">px</span>
                </div>
              </label>

              <label className="block">
                <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Style</span>
                <select
                  aria-label="Border style"
                  value={normalizeSectionBorderStyle(borderStyle)}
                  onChange={(event) => {
                    onChange({ borderStyle: event.target.value });
                  }}
                  className={cn('mt-1.5 w-full', FLOATING_TOOLBAR_FIELD_CLASS)}
                >
                  {SECTION_BORDER_STYLE_OPTIONS.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="mt-2 flex items-center gap-2">
              <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Colour</span>
              <input
                type="color"
                aria-label="Border colour"
                value={normalizeColorToHex(borderColor) ?? '#20211f'}
                onChange={(event) => {
                  onChange({ borderColor: event.target.value });
                }}
                disabled={borderWidth <= 0}
                className="h-6 w-6 cursor-pointer rounded border border-neutral-700 bg-neutral-800 p-0 disabled:cursor-not-allowed disabled:opacity-40"
              />
              <input
                type="text"
                aria-label="Border colour hex"
                value={borderColor}
                placeholder="Inherit"
                onChange={(event) => {
                  onChange({ borderColor: event.target.value });
                }}
                className={cn(FLOATING_TOOLBAR_FIELD_CLASS, 'w-full font-mono text-[11px]')}
              />
            </div>
            {borderWidth <= 0 ? (
              <p className={POPOVER_HINT_CLASS}>Set a border width above 0 to show the border.</p>
            ) : null}
          </div>

          <div className="mt-4 border-t border-neutral-800 pt-3">
            <label className="block">
              <span className={POPOVER_GROUP_LABEL_CLASS}>Corners</span>
              <div className="mt-2 flex items-center gap-1">
                <input
                  type="number"
                  min={0}
                  max={MAX_SECTION_BORDER_RADIUS}
                  step={1}
                  aria-label="Corner radius in pixels"
                  value={borderRadius}
                  onChange={(event) => {
                    const next = Number(event.target.value);
                    onChange({
                      borderRadius: clampSectionBorderRadius(Number.isNaN(next) ? 0 : next),
                    });
                  }}
                  className={cn(FLOATING_TOOLBAR_FIELD_CLASS, 'w-full')}
                />
                <span className="text-[10px] text-neutral-500">px</span>
              </div>
            </label>
            <p className={POPOVER_HINT_CLASS}>
              Radius is visible when the section is narrower than the column.
            </p>
          </div>
        </div>
      ) : null}
    </div>
  );

  return (
    <>
      {anchorControl}
      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
      {backgroundControl}
      {styleControl}
      <button
        type="button"
        onClick={() => {
          onChange({
            position: 'fixed',
            insetRight: 24,
            insetBottom: 24,
            borderRadiusFull: true,
            widthMode: 'fit',
            boxShadow: 'lg',
          });
        }}
        className={FLOATING_TOOLBAR_BUTTON_CLASS}
        title="Make this section a floating bottom-right container"
      >
        Float
      </button>
      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Height</span>
        <select
          aria-label="Section height"
          value={activeHeightMode}
          onChange={(event) => {
            setHeightMode(event.target.value as SectionHeightMode);
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {SECTION_HEIGHT_MODE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
    </>
  );
}
