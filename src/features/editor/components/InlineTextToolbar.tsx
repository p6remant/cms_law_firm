import { useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, Ref } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Bold,
  ChevronDown,
  Italic,
  Link2,
  List,
  ListOrdered,
  Strikethrough,
  Underline,
} from 'lucide-react';
import type { TextAlign } from '@/features/editor/types';
import {
  FONT_SIZE_PX_PRESETS,
  type ToolbarPosition,
} from '@/features/editor/utils/inline-text-utils';
import {
  type ActiveToolbarFormats,
  BLOCK_FORMAT_OPTIONS,
  COLOR_SWATCHES,
  normalizeColorToHex,
  TOOLBAR_ALIGN_OPTIONS,
  type TextStyleVariant,
} from '@/features/editor/utils/inline-toolbar-utils';
import { cn } from '@/lib/utils';

const ACTIVE_TOOLBAR_BUTTON_CLASS = 'bg-sky-600/25 text-sky-300 ring-1 ring-sky-500/50';
const TOOLBAR_BUTTON_CLASS =
  'inline-flex h-8 w-8 items-center justify-center rounded text-neutral-200 hover:bg-neutral-800 hover:text-white';

const ALIGN_ICONS = {
  left: AlignLeft,
  center: AlignCenter,
  right: AlignRight,
} as const;

export interface InlineTextToolbarProps {
  toolbarRef?: Ref<HTMLDivElement>;
  position: ToolbarPosition;
  activeFormats: ActiveToolbarFormats;
  activeAlign: TextAlign;
  activeColor: string;
  activeFontSizePx: number;
  displayedFontSize: string;
  onSaveSelection: () => void;
  onFormat: (
    command: 'bold' | 'italic' | 'underline' | 'strikeThrough',
    fallbackTag: string
  ) => void;
  onList: (command: 'insertUnorderedList' | 'insertOrderedList', listTag: 'ul' | 'ol') => void;
  onAlignChange: (align: TextAlign) => void;
  onStyleVariantChange: (variant: TextStyleVariant) => void;
  onColorApply: (color: string) => void;
  onFontSizeInput: (raw: string) => void;
  onFontSizeCommit: (raw?: string) => void;
  onFontSizeStep: (direction: 'up' | 'down') => void;
  onApplyLink: (url: string) => void;
  onUnlink: () => void;
}

export function InlineTextToolbar({
  toolbarRef,
  position,
  activeFormats,
  activeAlign,
  activeColor,
  activeFontSizePx,
  displayedFontSize,
  onSaveSelection,
  onFormat,
  onList,
  onAlignChange,
  onStyleVariantChange,
  onColorApply,
  onFontSizeInput,
  onFontSizeCommit,
  onFontSizeStep,
  onApplyLink,
  onUnlink,
}: InlineTextToolbarProps) {
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);
  const [showAlignMenu, setShowAlignMenu] = useState(false);

  const normalizedEffectiveColor = normalizeColorToHex(activeFormats.color ?? activeColor);
  const ActiveAlignIcon = ALIGN_ICONS[activeAlign];

  const closePopovers = () => {
    setShowLinkInput(false);
    setShowColorMenu(false);
    setShowFontSizeMenu(false);
    setShowAlignMenu(false);
  };

  const stopEventPropagation = (
    event: ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>
  ) => {
    event.stopPropagation();
  };

  const handleApplyLink = () => {
    onApplyLink(linkUrl);
    setLinkUrl('');
    setShowLinkInput(false);
  };

  const handleAlignSelect = (align: TextAlign) => {
    closePopovers();
    onAlignChange(align);
  };

  return (
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label="Text formatting toolbar"
      data-placement={position.placement}
      style={{ top: position.top, left: position.left }}
      onPointerDown={stopEventPropagation}
      onMouseDown={(event) => {
        event.stopPropagation();
        const tagName = (event.target as HTMLElement).tagName;
        if (tagName !== 'INPUT' && tagName !== 'SELECT') {
          event.preventDefault();
        }
      }}
      onClick={stopEventPropagation}
      className="fixed z-[9999] flex w-max max-w-[calc(100vw-1rem)] flex-wrap items-center gap-1 rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-neutral-100 shadow-xl"
    >
      <button
        type="button"
        title="Bold"
        aria-label="Bold"
        aria-pressed={activeFormats.bold}
        onClick={() => {
          closePopovers();
          onFormat('bold', 'strong');
        }}
        className={cn(TOOLBAR_BUTTON_CLASS, activeFormats.bold && ACTIVE_TOOLBAR_BUTTON_CLASS)}
      >
        <Bold className="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Italic"
        aria-label="Italic"
        aria-pressed={activeFormats.italic}
        onClick={() => {
          closePopovers();
          onFormat('italic', 'em');
        }}
        className={cn(TOOLBAR_BUTTON_CLASS, activeFormats.italic && ACTIVE_TOOLBAR_BUTTON_CLASS)}
      >
        <Italic className="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Underline"
        aria-label="Underline"
        aria-pressed={activeFormats.underline}
        onClick={() => {
          closePopovers();
          onFormat('underline', 'u');
        }}
        className={cn(TOOLBAR_BUTTON_CLASS, activeFormats.underline && ACTIVE_TOOLBAR_BUTTON_CLASS)}
      >
        <Underline className="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Strikethrough"
        aria-label="Strikethrough"
        aria-pressed={activeFormats.strikeThrough}
        onClick={() => {
          closePopovers();
          onFormat('strikeThrough', 's');
        }}
        className={cn(
          TOOLBAR_BUTTON_CLASS,
          activeFormats.strikeThrough && ACTIVE_TOOLBAR_BUTTON_CLASS
        )}
      >
        <Strikethrough className="h-4 w-4" />
      </button>

      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-neutral-700" />

      <div className="relative">
        <button
          type="button"
          title="Insert link"
          aria-label="Insert link"
          aria-pressed={activeFormats.link}
          aria-expanded={showLinkInput}
          onClick={() => {
            onSaveSelection();
            const nextOpen = !showLinkInput;
            if (nextOpen) {
              setLinkUrl(activeFormats.linkHref ?? '');
            }
            closePopovers();
            setShowLinkInput(nextOpen);
          }}
          className={cn(
            TOOLBAR_BUTTON_CLASS,
            (activeFormats.link || showLinkInput) && ACTIVE_TOOLBAR_BUTTON_CLASS
          )}
        >
          <Link2 className="h-4 w-4" />
        </button>
        {showLinkInput && (
          <div className="absolute top-9 left-0 z-50 w-64 rounded-md border border-neutral-700 bg-neutral-900 p-2 shadow-lg">
            <input
              type="url"
              value={linkUrl}
              onChange={(event) => {
                setLinkUrl(event.target.value);
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  event.preventDefault();
                  handleApplyLink();
                } else if (event.key === 'Escape') {
                  event.preventDefault();
                  event.stopPropagation();
                  setShowLinkInput(false);
                }
              }}
              placeholder="https://example.com"
              className="h-8 w-full rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-white outline-none focus:border-sky-500"
            />
            <div className="mt-1.5 flex items-center justify-end gap-1.5">
              {activeFormats.link && (
                <button
                  type="button"
                  onClick={() => {
                    onUnlink();
                    setShowLinkInput(false);
                    setLinkUrl('');
                  }}
                  className="h-7 rounded border border-neutral-700 bg-neutral-800 px-2.5 text-xs font-medium text-neutral-200 hover:bg-neutral-700 hover:text-white"
                >
                  Unlink
                </button>
              )}
              <button
                type="button"
                onClick={handleApplyLink}
                className="h-7 rounded bg-sky-600 px-2.5 text-xs font-medium text-white hover:bg-sky-500"
              >
                Apply
              </button>
            </div>
          </div>
        )}
      </div>

      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-neutral-700" />

      <button
        type="button"
        title="Numbered list"
        aria-label="Numbered list"
        aria-pressed={activeFormats.orderedList}
        onClick={() => {
          closePopovers();
          onList('insertOrderedList', 'ol');
        }}
        className={cn(
          TOOLBAR_BUTTON_CLASS,
          activeFormats.orderedList && ACTIVE_TOOLBAR_BUTTON_CLASS
        )}
      >
        <ListOrdered className="h-4 w-4" />
      </button>
      <button
        type="button"
        title="Bulleted list"
        aria-label="Bulleted list"
        aria-pressed={activeFormats.unorderedList}
        onClick={() => {
          closePopovers();
          onList('insertUnorderedList', 'ul');
        }}
        className={cn(
          TOOLBAR_BUTTON_CLASS,
          activeFormats.unorderedList && ACTIVE_TOOLBAR_BUTTON_CLASS
        )}
      >
        <List className="h-4 w-4" />
      </button>

      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-neutral-700" />

      <div className="relative">
        <button
          type="button"
          title="Text color"
          aria-label="Text color"
          aria-expanded={showColorMenu}
          onClick={() => {
            onSaveSelection();
            const nextOpen = !showColorMenu;
            closePopovers();
            setShowColorMenu(nextOpen);
          }}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded px-2 text-xs font-semibold text-neutral-200 hover:bg-neutral-800 hover:text-white',
            showColorMenu && ACTIVE_TOOLBAR_BUTTON_CLASS
          )}
        >
          <span
            className="underline decoration-2"
            style={{ textDecorationColor: activeColor || '#38bdf8' }}
          >
            A
          </span>
          <ChevronDown className="h-3 w-3 text-neutral-400" />
        </button>
        {showColorMenu && (
          <div className="absolute top-9 left-0 z-50 flex items-center gap-1 rounded-md border border-neutral-700 bg-neutral-900 p-1.5 shadow-lg">
            {COLOR_SWATCHES.map((swatch) => {
              const isSelected = normalizeColorToHex(swatch) === normalizedEffectiveColor;
              return (
                <button
                  key={swatch}
                  type="button"
                  aria-label={`Color ${swatch}`}
                  aria-pressed={isSelected}
                  onClick={() => {
                    onColorApply(swatch);
                    setShowColorMenu(false);
                  }}
                  style={{ backgroundColor: swatch }}
                  className={cn(
                    'h-5 w-5 rounded-sm border border-neutral-600',
                    isSelected && 'ring-2 ring-sky-400 ring-offset-1 ring-offset-neutral-900'
                  )}
                />
              );
            })}
            <input
              type="color"
              aria-label="Custom text color"
              value={normalizedEffectiveColor ?? '#334155'}
              onChange={(event) => {
                onColorApply(event.target.value);
                setShowColorMenu(false);
              }}
              className="h-5 w-5 cursor-pointer border-0 bg-transparent p-0"
            />
          </div>
        )}
      </div>

      <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-neutral-700" />

      <div className="relative">
        <button
          type="button"
          title="Alignment"
          aria-label={`Alignment: ${activeAlign}`}
          aria-expanded={showAlignMenu}
          onClick={() => {
            const nextOpen = !showAlignMenu;
            closePopovers();
            setShowAlignMenu(nextOpen);
          }}
          className={cn(
            'inline-flex h-8 items-center gap-1 rounded px-2 text-neutral-200 hover:bg-neutral-800 hover:text-white',
            showAlignMenu && ACTIVE_TOOLBAR_BUTTON_CLASS
          )}
        >
          <ActiveAlignIcon className="h-4 w-4" />
          <ChevronDown className="h-3 w-3 text-neutral-400" />
        </button>
        {showAlignMenu && (
          <div className="absolute top-9 left-0 z-50 w-36 rounded-md border border-neutral-700 bg-neutral-900 py-1 shadow-lg">
            {TOOLBAR_ALIGN_OPTIONS.map((option) => {
              const OptionIcon = ALIGN_ICONS[option.value];
              return (
                <button
                  key={option.value}
                  type="button"
                  onClick={() => {
                    handleAlignSelect(option.value);
                  }}
                  className={cn(
                    'flex w-full items-center gap-2 px-2.5 py-1.5 text-left text-xs hover:bg-neutral-800',
                    activeAlign === option.value ? ACTIVE_TOOLBAR_BUTTON_CLASS : 'text-neutral-200'
                  )}
                >
                  <OptionIcon className="h-3.5 w-3.5" />
                  {option.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <select
        aria-label="Text style"
        value={activeFormats.styleVariant}
        onChange={(event) => {
          closePopovers();
          onStyleVariantChange(event.target.value as TextStyleVariant);
        }}
        className="h-8 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100 outline-none"
      >
        {BLOCK_FORMAT_OPTIONS.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {/* MS Word-style font size combo: free text input + preset dropdown. */}
      <div className="relative flex h-8 items-center rounded border border-neutral-700 bg-neutral-800">
        <input
          type="text"
          inputMode="numeric"
          aria-label="Font size in px"
          value={displayedFontSize}
          onChange={(event) => {
            onFontSizeInput(event.target.value.replace(/[^0-9]/g, ''));
          }}
          onBlur={() => {
            onFontSizeCommit();
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              onFontSizeCommit();
              setShowFontSizeMenu(false);
            } else if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              setShowFontSizeMenu(false);
            } else if (event.key === 'ArrowUp' || event.key === 'ArrowDown') {
              event.preventDefault();
              onFontSizeStep(event.key === 'ArrowUp' ? 'up' : 'down');
            }
          }}
          className="w-9 bg-transparent pl-2 text-xs text-neutral-100 outline-none tabular-nums"
        />
        <span className="pr-1 text-[11px] text-neutral-400">px</span>
        <button
          type="button"
          aria-label="Select font size"
          title="Select font size"
          aria-expanded={showFontSizeMenu}
          onClick={() => {
            const nextOpen = !showFontSizeMenu;
            closePopovers();
            setShowFontSizeMenu(nextOpen);
          }}
          className="inline-flex h-full items-center border-l border-neutral-700 px-1 text-neutral-300 hover:bg-neutral-700 hover:text-white"
        >
          <ChevronDown className="h-3.5 w-3.5" />
        </button>
        {showFontSizeMenu && (
          <div className="absolute top-9 right-0 z-50 max-h-48 w-20 overflow-y-auto rounded-md border border-neutral-700 bg-neutral-900 py-1 shadow-lg">
            {FONT_SIZE_PX_PRESETS.map((preset) => (
              <button
                key={preset}
                type="button"
                onClick={() => {
                  onFontSizeCommit(String(preset));
                  setShowFontSizeMenu(false);
                }}
                className={cn(
                  'flex w-full items-center justify-between px-2.5 py-1 text-left text-xs hover:bg-neutral-800',
                  activeFontSizePx === preset ? ACTIVE_TOOLBAR_BUTTON_CLASS : 'text-neutral-200'
                )}
              >
                <span>{preset}</span>
                <span className="text-[10px] text-neutral-400">px</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
