import { useId, useRef, useState } from 'react';
import { Anchor, ChevronDown, Link2, Unlink2, X } from 'lucide-react';
import {
  FLOATING_TOOLBAR_ACTIVE_CLASS,
  FLOATING_TOOLBAR_DIVIDER_CLASS,
  FLOATING_TOOLBAR_FIELD_CLASS,
  FLOATING_TOOLBAR_LABEL_CLASS,
  FLOATING_TOOLBAR_SUBMIT_CLASS,
} from '@/features/editor/components/FloatingBlockToolbar';
import { ToolbarPopover } from '@/features/editor/components/ToolbarPopover';
import {
  BUTTON_COLOR_OPTIONS,
  BUTTON_RADIUS_OPTIONS,
  BUTTON_SIZE_OPTIONS,
  BUTTON_VARIANT_OPTIONS,
} from '@/features/editor/config/button-styles';
import type {
  ButtonAction,
  ButtonColor,
  ButtonRadius,
  ButtonSize,
  ButtonVariant,
} from '@/features/editor/types';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import { normalizeLinkUrl } from '@/features/editor/utils/inline-text-utils';
import { cn } from '@/lib/utils';

const TOOLBAR_BUTTON_CLASS =
  'inline-flex h-8 items-center gap-1.5 rounded px-2 text-xs font-medium text-neutral-200 transition hover:bg-neutral-800 hover:text-white';
const POPOVER_LABEL_CLASS = 'mt-3 block text-xs font-medium text-neutral-200';
const POPOVER_HINT_CLASS = 'mt-1.5 text-[11px] text-neutral-500';

export type ButtonLinkPatch = {
  action: ButtonAction;
  href: string;
  anchorId: string;
  target?: '_self' | '_blank';
};

export type ButtonBlockToolbarProps = {
  variant: ButtonVariant;
  color: ButtonColor;
  size: ButtonSize;
  borderRadius: ButtonRadius;
  fullWidth?: boolean;
  showLinkControls?: boolean;
  action?: ButtonAction;
  href?: string;
  target?: '_self' | '_blank';
  anchorId?: string;
  onChange: (patch: Record<string, unknown>) => void;
};

type OpenPopover = 'link' | 'anchor' | null;

/**
 * Canvas toolbar shared by the Button and Submit button blocks: variant,
 * colour, size, radius, and (for the basic Button) its link/anchor destination.
 * Icon controls stay in the properties panel until an icon library is wired up.
 *
 * The destination controls mirror the Link block: `L` opens the URL editor, `A`
 * opens the anchor editor, and once a destination is set the active control
 * stays while the other one is replaced by `UL` (unlink).
 */
export function ButtonBlockToolbar({
  variant,
  color,
  size,
  borderRadius,
  fullWidth = false,
  showLinkControls = false,
  action = 'none',
  href = '',
  target = '_self',
  anchorId = '',
  onChange,
}: ButtonBlockToolbarProps) {
  const [openPopover, setOpenPopover] = useState<OpenPopover>(null);
  const [linkUrl, setLinkUrl] = useState('');
  const [linkTarget, setLinkTarget] = useState<'_self' | '_blank'>('_self');
  const [anchorDraft, setAnchorDraft] = useState('');
  const urlInputId = useId();
  const targetSelectId = useId();
  const anchorInputId = useId();
  const linkTriggerRef = useRef<HTMLButtonElement>(null);
  const anchorTriggerRef = useRef<HTMLButtonElement>(null);

  const sanitizedAnchorDraft = sanitizeAnchorId(anchorDraft);
  const hasLink = action === 'link';
  const hasAnchor = action === 'anchor';
  const normalizedLinkDraft = normalizeLinkUrl(linkUrl);

  const closePopover = () => {
    setOpenPopover(null);
    setLinkUrl('');
    setAnchorDraft('');
  };

  const togglePopover = (next: Exclude<OpenPopover, null>) => {
    const nextOpen = openPopover === next ? null : next;
    setOpenPopover(nextOpen);
    if (nextOpen === 'link') {
      setLinkUrl(href);
      setLinkTarget(target === '_blank' ? '_blank' : '_self');
      setAnchorDraft('');
    } else if (nextOpen === 'anchor') {
      setAnchorDraft(anchorId);
      setLinkUrl('');
    }
  };

  const applyLink = () => {
    if (!normalizedLinkDraft) return;
    onChange({
      action: 'link',
      href: normalizedLinkDraft,
      target: linkTarget,
      anchorId: '',
    });
    closePopover();
  };

  const applyAnchor = () => {
    if (!sanitizedAnchorDraft) return;
    onChange({
      action: 'anchor',
      href: '',
      anchorId: sanitizedAnchorDraft,
    });
    closePopover();
  };

  const removeDestination = () => {
    onChange({ action: 'none', href: '', anchorId: '' });
    closePopover();
  };

  const linkControl = (
    <>
      <button
        ref={linkTriggerRef}
        type="button"
        title="Insert link"
        aria-label="Insert link"
        aria-pressed={hasLink}
        aria-expanded={openPopover === 'link'}
        onClick={() => {
          togglePopover('link');
        }}
        className={cn(
          TOOLBAR_BUTTON_CLASS,
          (hasLink || openPopover === 'link') && FLOATING_TOOLBAR_ACTIVE_CLASS
        )}
      >
        <Link2 aria-hidden="true" className="h-3.5 w-3.5" />
      </button>

      <ToolbarPopover triggerRef={linkTriggerRef} open={openPopover === 'link'} label="Button link">
        <div className="flex items-center justify-between">
          <h3 className="text-sm font-medium text-neutral-100">Link</h3>
          <button
            type="button"
            aria-label="Close link editor"
            onClick={closePopover}
            className="inline-flex h-6 w-6 items-center justify-center rounded text-neutral-400 transition hover:bg-neutral-800 hover:text-neutral-100"
          >
            <X aria-hidden="true" className="h-4 w-4" />
          </button>
        </div>

        <label htmlFor={urlInputId} className={POPOVER_LABEL_CLASS}>
          URL
        </label>
        <input
          id={urlInputId}
          type="url"
          autoFocus
          value={linkUrl}
          onChange={(event) => {
            setLinkUrl(event.target.value);
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') {
              event.preventDefault();
              applyLink();
            } else if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              closePopover();
            }
          }}
          placeholder="eg. https://google.com"
          className={cn('mt-1.5 w-full', FLOATING_TOOLBAR_FIELD_CLASS)}
        />

        <label htmlFor={targetSelectId} className={POPOVER_LABEL_CLASS}>
          Open Link In
        </label>
        <div className="relative mt-1.5">
          <select
            id={targetSelectId}
            value={linkTarget}
            onChange={(event) => {
              setLinkTarget(event.target.value === '_blank' ? '_blank' : '_self');
            }}
            className={cn('w-full appearance-none pr-8', FLOATING_TOOLBAR_FIELD_CLASS)}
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
            disabled={!normalizedLinkDraft}
            onClick={applyLink}
            className={FLOATING_TOOLBAR_SUBMIT_CLASS}
          >
            Submit
          </button>
        </div>
      </ToolbarPopover>
    </>
  );

  const anchorControl = (
    <>
      <button
        ref={anchorTriggerRef}
        type="button"
        title="Set anchor"
        aria-label="Set anchor"
        aria-pressed={hasAnchor}
        aria-expanded={openPopover === 'anchor'}
        onClick={() => {
          togglePopover('anchor');
        }}
        className={cn(
          TOOLBAR_BUTTON_CLASS,
          (hasAnchor || openPopover === 'anchor') && FLOATING_TOOLBAR_ACTIVE_CLASS
        )}
      >
        <Anchor aria-hidden="true" className="h-3.5 w-3.5" />
      </button>

      <ToolbarPopover
        triggerRef={anchorTriggerRef}
        open={openPopover === 'anchor'}
        label="Button anchor"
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

        <label htmlFor={anchorInputId} className={POPOVER_LABEL_CLASS}>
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
            } else if (event.key === 'Escape') {
              event.preventDefault();
              event.stopPropagation();
              closePopover();
            }
          }}
          placeholder="eg. pricing"
          className={cn('mt-1.5 w-full', FLOATING_TOOLBAR_FIELD_CLASS)}
        />

        <p className={POPOVER_HINT_CLASS}>
          Links to this block use{' '}
          <span className="font-mono text-neutral-300">#{sanitizedAnchorDraft || 'anchor'}</span>.
        </p>

        <div className="mt-4 flex items-center justify-end">
          <button
            type="button"
            disabled={!sanitizedAnchorDraft}
            onClick={applyAnchor}
            className={FLOATING_TOOLBAR_SUBMIT_CLASS}
          >
            Save
          </button>
        </div>
      </ToolbarPopover>
    </>
  );

  const unlinkControl = (
    <button
      type="button"
      title="Remove link or anchor"
      aria-label="Remove link or anchor"
      onClick={removeDestination}
      className={TOOLBAR_BUTTON_CLASS}
    >
      <Unlink2 aria-hidden="true" className="h-3.5 w-3.5" />
    </button>
  );

  return (
    <>
      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Variant</span>
        <select
          aria-label="Variant"
          value={variant}
          onChange={(event) => {
            onChange({ variant: event.target.value });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {BUTTON_VARIANT_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Color</span>
        <select
          aria-label="Color"
          value={color}
          onChange={(event) => {
            onChange({ color: event.target.value });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {BUTTON_COLOR_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Radius</span>
        <select
          aria-label="Border radius"
          value={borderRadius}
          onChange={(event) => {
            onChange({ borderRadius: event.target.value });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {BUTTON_RADIUS_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Size</span>
        <select
          aria-label="Button size"
          value={size}
          onChange={(event) => {
            onChange({ size: event.target.value });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          {BUTTON_SIZE_OPTIONS.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>

      <label className="flex items-center gap-1.5">
        <span className={FLOATING_TOOLBAR_LABEL_CLASS}>Width</span>
        <select
          aria-label="Button width"
          value={fullWidth ? 'full' : 'fit'}
          onChange={(event) => {
            onChange({ fullWidth: event.target.value === 'full' });
          }}
          className={FLOATING_TOOLBAR_FIELD_CLASS}
        >
          <option value="fit">Hug content</option>
          <option value="full">Full width</option>
        </select>
      </label>

      {showLinkControls ? (
        <>
          <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
          {/* Once a destination is set the block shows its active control plus
              Unlink, instead of both destination buttons. */}
          {!hasAnchor && linkControl}
          {!hasLink && anchorControl}
          {(hasLink || hasAnchor) && unlinkControl}
        </>
      ) : null}
    </>
  );
}
