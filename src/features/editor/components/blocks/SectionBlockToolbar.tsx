import { useId, useRef, useState } from 'react';
import { useGetPuck, usePuck } from '@puckeditor/core';
import { Anchor, AlignCenter, AlignLeft, AlignRight, SlidersHorizontal, X } from 'lucide-react';
import { ColorSwatchPopover } from '@/features/editor/components/ColorSwatchPopover';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_BUTTON_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
  FLOATING_TOOLBAR_SUBMIT_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { ToolbarPopover } from '@/features/editor/components/ToolbarPopover';
import { SURFACE_SWATCHES } from '@/features/editor/config/color-swatches';
import { useAnchorIdConflict } from '@/features/editor/hooks/useAnchorIdConflict';
import type {
  LayoutFieldProps,
  SectionBackground,
  SectionContentAlign,
  SectionHeightMode,
} from '@/features/editor/types';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import { clampMinHeightPx } from '@/features/editor/utils/layout-utils';
import { withoutMinHeight } from '@/features/editor/utils/resize-aspect-utils';
import {
  DEFAULT_SECTION_MIN_HEIGHT_PX,
  SECTION_HEIGHT_MODE_OPTIONS,
  resolveSectionBackgroundFromHex,
  resolveSectionBackgroundHex,
  resolveSectionHeightMode,
} from '@/features/editor/utils/section-utils';
import { cn } from '@/lib/utils';

const POPOVER_LABEL_CLASS = 'block text-xs font-medium text-neutral-200';

export type SectionBlockToolbarProps = {
  componentId: string;
  anchorId: string;
  background: SectionBackground;
  backgroundColor: string;
  heightMode: SectionHeightMode;
  /** Horizontal alignment of the blocks inside the section. */
  contentAlign?: SectionContentAlign;
  layout?: Partial<LayoutFieldProps>;
  /** A Navbar is a landmark only, so it hides the anchor control. */
  showAnchor?: boolean;
  onChange: (patch: Record<string, unknown>) => void;
};

type OpenPopover = 'anchor' | 'background' | null;

const CONTENT_ALIGN_OPTIONS: {
  value: SectionContentAlign;
  label: string;
  icon: typeof AlignLeft;
}[] = [
  { value: 'start', label: 'Left', icon: AlignLeft },
  { value: 'center', label: 'Center', icon: AlignCenter },
  { value: 'end', label: 'Right', icon: AlignRight },
];

/**
 * Canvas toolbar for the Section block: anchor, background and height, plus the
 * duplicate/delete actions added by `FloatingBlockToolbar`. Border, radius and
 * padding live in the Style panel in the right sidebar.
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
  heightMode,
  contentAlign,
  layout,
  showAnchor = true,
  onChange,
}: SectionBlockToolbarProps) {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const [anchorDraft, setAnchorDraft] = useState('');
  const anchorInputId = useId();
  const anchorTriggerRef = useRef<HTMLButtonElement>(null);
  const styleTriggerRef = useRef<HTMLButtonElement>(null);
  const getPuck = useGetPuck();
  const { appState } = usePuck();
  const isStylePanelActive = appState.ui.rightSideBarVisible && appState.ui.fieldTab === 'Style';

  const sanitizedAnchor = sanitizeAnchorId(anchorId);
  const sanitizedDraft = sanitizeAnchorId(anchorDraft);
  const savedConflict = useAnchorIdConflict(componentId, sanitizedAnchor);
  const draftConflict = useAnchorIdConflict(componentId, sanitizedDraft);
  const activeHeightMode = resolveSectionHeightMode(heightMode, layout);
  const activeContentAlign = contentAlign ?? 'start';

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

  const anchorControl = (
    <>
      <button
        ref={anchorTriggerRef}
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

      <ToolbarPopover
        triggerRef={anchorTriggerRef}
        open={openPopover === 'anchor'}
        label="Section anchor"
      >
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

        <p className="mt-1.5 text-[11px] leading-relaxed text-neutral-500">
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
      </ToolbarPopover>
    </>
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
    <button
      ref={styleTriggerRef}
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
  );

  return (
    <>
      {showAnchor ? (
        <>
          {anchorControl}
          <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
        </>
      ) : null}
      {backgroundControl}
      {styleControl}
      <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />

      <div className="flex items-center gap-0.5" role="group" aria-label="Content alignment">
        {CONTENT_ALIGN_OPTIONS.map((option) => {
          const Icon = option.icon;
          const isActive = activeContentAlign === option.value;

          return (
            <button
              key={option.value}
              type="button"
              aria-label={`Align content ${option.label.toLowerCase()}`}
              aria-pressed={isActive}
              title={`Align content ${option.label.toLowerCase()}`}
              onClick={() => {
                // Pressing the active option returns the section to its legacy
                // per-block placement.
                onChange({ contentAlign: isActive ? undefined : option.value });
              }}
              className={cn(
                FLOATING_TOOLBAR_BUTTON_CLASS,
                'px-2',
                isActive && FLOATING_TOOLBAR_ACTIVE_CLASS
              )}
            >
              <Icon aria-hidden="true" className="h-3.5 w-3.5" />
            </button>
          );
        })}
      </div>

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
