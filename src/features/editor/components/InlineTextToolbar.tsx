import { useId, useState } from 'react';
import type { MouseEvent as ReactMouseEvent, PointerEvent as ReactPointerEvent, Ref } from 'react';
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  Anchor,
  Bold,
  ChevronDown,
  Italic,
  Link2,
  List,
  ListOrdered,
  Strikethrough,
  Underline,
  Unlink2,
  X,
} from 'lucide-react';
import type { TextAlign } from '@/features/editor/types';
import { FLOATING_TOOLBAR_ACTIVE_CLASS } from '@/features/editor/components/FloatingBlockToolbar';
import { FONT_FAMILY_OPTIONS } from '@/features/editor/config/field-options';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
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

/** Shared flat gray active state, matching the media block toolbars. */
const ACTIVE_TOOLBAR_BUTTON_CLASS = FLOATING_TOOLBAR_ACTIVE_CLASS;
const TOOLBAR_BUTTON_CLASS =
  'inline-flex h-8 w-8 items-center justify-center rounded text-neutral-200 hover:bg-neutral-800 hover:text-white';
const TOOLBAR_FIELD_CLASS =
  'h-9 w-full rounded border border-neutral-600 bg-neutral-800 px-2.5 text-xs text-white outline-none placeholder:text-neutral-500 focus:border-violet-400';
const TOOLBAR_SUBMIT_CLASS =
  'h-8 rounded bg-violet-500 px-4 text-xs font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50';

const ALIGN_ICONS = {
  left: AlignLeft,
  center: AlignCenter,
  right: AlignRight,
} as const;

export type LinkToolbarVariant = 'full' | 'link';

export interface InlineTextToolbarProps {
  toolbarRef?: Ref<HTMLDivElement>;
  position: ToolbarPosition;
  /** `full` renders every control; `link` only inline styles plus link/anchor. */
  variant?: LinkToolbarVariant;
  /** Current anchor id of the edited block, if any. */
  anchorId?: string;
  activeFormats: ActiveToolbarFormats;
  activeAlign: TextAlign;
  activeColor: string;
  activeFontSizePx: number;
  activeFontFamily: string;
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
  onFontFamilyChange: (fontFamily: string) => void;
  onApplyLink: (url: string, target: LinkTarget) => void;
  onApplyAnchor: (anchorId: string) => void;
  onUnlink: () => void;
}

export type LinkTarget = '_self' | '_blank';

export function InlineTextToolbar({
  toolbarRef,
  position,
  variant = 'full',
  anchorId = '',
  activeFormats,
  activeAlign,
  activeColor,
  activeFontSizePx,
  activeFontFamily,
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
  onFontFamilyChange,
  onApplyLink,
  onApplyAnchor,
  onUnlink,
}: InlineTextToolbarProps) {
  const [showLinkInput, setShowLinkInput] = useState(false);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTarget, setLinkTarget] = useState<LinkTarget>('_self');
  const [showAnchorInput, setShowAnchorInput] = useState(false);
  const [anchorDraft, setAnchorDraft] = useState('');
  const linkUrlInputId = useId();
  const linkTargetSelectId = useId();
  const anchorInputId = useId();
  const [showColorMenu, setShowColorMenu] = useState(false);
  const [showFontSizeMenu, setShowFontSizeMenu] = useState(false);
  const [showAlignMenu, setShowAlignMenu] = useState(false);

  const normalizedEffectiveColor = normalizeColorToHex(activeFormats.color ?? activeColor);
  const ActiveAlignIcon = ALIGN_ICONS[activeAlign];

  const hasLink = activeFormats.link;
  const hasAnchor = anchorId.length > 0;
  const sanitizedAnchorDraft = sanitizeAnchorId(anchorDraft);
  const isLinkVariant = variant === 'link';

  const closePopovers = () => {
    setShowLinkInput(false);
    setShowColorMenu(false);
    setShowFontSizeMenu(false);
    setShowAlignMenu(false);
    setShowAnchorInput(false);
  };

  const stopEventPropagation = (
    event: ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>
  ) => {
    event.stopPropagation();
  };

  const handleApplyLink = () => {
    onApplyLink(linkUrl, linkTarget);
    setLinkUrl('');
    setShowLinkInput(false);
  };

  const closeLinkPopover = () => {
    setShowLinkInput(false);
    setLinkUrl('');
  };

  const handleApplyAnchor = () => {
    if (!sanitizedAnchorDraft) return;
    onApplyAnchor(sanitizedAnchorDraft);
    setAnchorDraft('');
    setShowAnchorInput(false);
  };

  const closeAnchorPopover = () => {
    setShowAnchorInput(false);
    setAnchorDraft('');
  };

  const handleAlignSelect = (align: TextAlign) => {
    closePopovers();
    onAlignChange(align);
  };

  const linkControl = (
    <div className="relative">
      <button
        type="button"
        title="Insert link"
        aria-label="Insert link"
        aria-pressed={hasLink}
        aria-expanded={showLinkInput}
        onClick={() => {
          onSaveSelection();
          const nextOpen = !showLinkInput;
          closePopovers();
          if (nextOpen) {
            setLinkUrl(activeFormats.linkHref ?? '');
            setLinkTarget(activeFormats.linkTarget === '_blank' ? '_blank' : '_self');
          }
          setShowLinkInput(nextOpen);
        }}
        className={cn(
          TOOLBAR_BUTTON_CLASS,
          (hasLink || showLinkInput) && ACTIVE_TOOLBAR_BUTTON_CLASS
        )}
      >
        <Link2 className="h-4 w-4" />
      </button>
      {showLinkInput && (
        <div
          role="dialog"
          aria-label="Link"
          className="absolute top-9 left-0 z-50 w-[302px] rounded-md border border-neutral-700 bg-neutral-900 p-3 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-neutral-100">Link</h3>
            <button
              type="button"
              aria-label="Close link editor"
              onClick={closeLinkPopover}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <label
            htmlFor={linkUrlInputId}
            className="mt-3 block text-xs font-medium text-neutral-200"
          >
            URL
          </label>
          <input
            id={linkUrlInputId}
            type="url"
            autoFocus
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
                closeLinkPopover();
              }
            }}
            placeholder="eg. https://google.com"
            className={cn('mt-1.5', TOOLBAR_FIELD_CLASS)}
          />

          <label
            htmlFor={linkTargetSelectId}
            className="mt-3 block text-xs font-medium text-neutral-200"
          >
            Open Link In
          </label>
          <div className="relative mt-1.5">
            <select
              id={linkTargetSelectId}
              value={linkTarget}
              onChange={(event) => {
                setLinkTarget(event.target.value === '_blank' ? '_blank' : '_self');
              }}
              className={cn('appearance-none pr-8', TOOLBAR_FIELD_CLASS)}
            >
              <option value="_self">Current window</option>
              <option value="_blank">New window</option>
            </select>
            <ChevronDown
              aria-hidden="true"
              className="pointer-events-none absolute top-1/2 right-2.5 h-4 w-4 -translate-y-1/2 text-neutral-400"
            />
          </div>

          <div className="mt-4 flex items-center justify-end">
            <button
              type="button"
              disabled={!linkUrl.trim()}
              onClick={handleApplyLink}
              className={TOOLBAR_SUBMIT_CLASS}
            >
              Submit
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const anchorControl = (
    <div className="relative">
      <button
        type="button"
        title="Set anchor"
        aria-label="Set anchor"
        aria-pressed={hasAnchor}
        aria-expanded={showAnchorInput}
        onClick={() => {
          const nextOpen = !showAnchorInput;
          closePopovers();
          if (nextOpen) {
            setAnchorDraft(anchorId);
          }
          setShowAnchorInput(nextOpen);
        }}
        className={cn(
          TOOLBAR_BUTTON_CLASS,
          (hasAnchor || showAnchorInput) && ACTIVE_TOOLBAR_BUTTON_CLASS
        )}
      >
        <Anchor className="h-4 w-4" />
      </button>
      {showAnchorInput && (
        <div
          role="dialog"
          aria-label="Anchor"
          className="absolute top-9 left-0 z-50 w-[260px] rounded-md border border-neutral-700 bg-neutral-900 p-3 shadow-xl"
        >
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-medium text-neutral-100">Anchor</h3>
            <button
              type="button"
              aria-label="Close anchor editor"
              onClick={closeAnchorPopover}
              className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <label
            htmlFor={anchorInputId}
            className="mt-3 block text-xs font-medium text-neutral-200"
          >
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
                handleApplyAnchor();
              } else if (event.key === 'Escape') {
                event.preventDefault();
                event.stopPropagation();
                closeAnchorPopover();
              }
            }}
            placeholder="eg. pricing"
            className={cn('mt-1.5', TOOLBAR_FIELD_CLASS)}
          />

          <p className="mt-1.5 text-[11px] text-neutral-500">
            Links to this block use{' '}
            <span className="font-mono text-neutral-300">#{sanitizedAnchorDraft || 'anchor'}</span>.
          </p>

          <div className="mt-4 flex items-center justify-end">
            <button
              type="button"
              disabled={!sanitizedAnchorDraft}
              onClick={handleApplyAnchor}
              className={TOOLBAR_SUBMIT_CLASS}
            >
              Save
            </button>
          </div>
        </div>
      )}
    </div>
  );

  const unlinkControl = (
    <button
      type="button"
      title="Remove link or anchor"
      aria-label="Remove link or anchor"
      onClick={() => {
        closePopovers();
        onUnlink();
      }}
      className={TOOLBAR_BUTTON_CLASS}
    >
      <Unlink2 className="h-4 w-4" />
    </button>
  );

  // Shared by both variants: colors the selection when there is one, otherwise
  // the whole block through its color prop.
  const colorControl = (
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
  );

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

      {isLinkVariant ? (
        <>
          {colorControl}

          <span aria-hidden="true" className="mx-0.5 h-5 w-px bg-neutral-700" />

          {/* Once a destination is set the block shows its active icon plus Unlink,
              instead of both destination buttons. */}
          {!(hasAnchor && !hasLink) && linkControl}
          {!hasLink && anchorControl}
          {(hasLink || hasAnchor) && unlinkControl}
        </>
      ) : (
        <>
          {linkControl}
          {hasLink && unlinkControl}
        </>
      )}

      {!isLinkVariant && (
        <>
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

          {colorControl}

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
                        activeAlign === option.value
                          ? ACTIVE_TOOLBAR_BUTTON_CLASS
                          : 'text-neutral-200'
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

          <select
            aria-label="Font family"
            title="Font family"
            value={activeFontFamily}
            onChange={(event) => {
              closePopovers();
              onFontFamilyChange(event.target.value);
            }}
            className="h-8 w-[132px] rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100 outline-none"
          >
            {FONT_FAMILY_OPTIONS.map((option) => (
              <option key={option.label} value={option.value}>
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
        </>
      )}
    </div>
  );
}
