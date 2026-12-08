import { Copy, Trash2 } from 'lucide-react';
import {
  type MouseEvent as ReactMouseEvent,
  type ReactNode,
  type PointerEvent as ReactPointerEvent,
  type RefObject,
  useEffect,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';
import { useFloatingToolbarPosition } from '@/features/editor/hooks/useFloatingToolbarPosition';
import {
  getListeningDocuments,
  isEventInsideRoot,
  type ElementLike,
} from '@/features/editor/utils/inline-text-utils';
import { cn } from '@/lib/utils';

export const FLOATING_TOOLBAR_BUTTON_CLASS =
  'inline-flex h-8 items-center gap-1.5 rounded px-2 text-xs font-medium text-neutral-200 transition hover:bg-neutral-800 hover:text-white';
/** Active state is a flat gray fill: no ring or border. */
export const FLOATING_TOOLBAR_ACTIVE_CLASS = 'bg-neutral-700 text-white';
export const FLOATING_TOOLBAR_FIELD_CLASS =
  'h-8 rounded border border-neutral-700 bg-neutral-800 px-2 text-xs text-neutral-100 outline-none focus:border-violet-400';
export const FLOATING_TOOLBAR_SUBMIT_CLASS =
  'h-8 rounded bg-violet-500 px-3 text-xs font-semibold text-white transition hover:bg-violet-400 disabled:cursor-not-allowed disabled:opacity-50';
export const FLOATING_TOOLBAR_LABEL_CLASS = 'text-[11px] font-medium text-neutral-400';
export const FLOATING_TOOLBAR_DIVIDER_CLASS = 'mx-0.5 h-5 w-px bg-neutral-700';
/** Block name shown at the start of a media toolbar. */
export const FLOATING_TOOLBAR_TITLE_CLASS =
  'px-1 text-[11px] font-medium text-neutral-400 select-none';
export const FLOATING_TOOLBAR_ICON_BUTTON_CLASS =
  'inline-flex h-7 w-7 items-center justify-center rounded text-neutral-300 transition hover:bg-neutral-800 hover:text-white focus:outline-none';

/**
 * Presses inside the media picker or on a resize handle keep the toolbar open:
 * picking media is part of the toolbar flow, and resizing a selected block must
 * not hide its controls.
 */
const TOOLBAR_EXEMPT_SELECTOR = '[data-media-picker-dialog], [data-resize-handle="true"]';

type FloatingBlockToolbarProps = {
  /** Block element the toolbar points at. */
  anchorRef: RefObject<HTMLElement | null>;
  open: boolean;
  onClose: () => void;
  ariaLabel: string;
  className?: string;
  /** Block name shown in a small font at the start of the toolbar. */
  label?: string;
  onDuplicate?: () => void;
  onDelete?: () => void;
  children: ReactNode;
};

/**
 * Editor-only toolbar that floats above a media block, matching the inline text
 * toolbar chrome. It portals to the canvas document body, closes on Escape or a
 * pointer press outside the block, and ignores presses inside the media picker
 * or on resize handles so choosing media and resizing keep the toolbar open.
 */
export function FloatingBlockToolbar({
  anchorRef,
  open,
  onClose,
  ariaLabel,
  className,
  label,
  onDuplicate,
  onDelete,
  children,
}: FloatingBlockToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const position = useFloatingToolbarPosition({
    anchorRef,
    toolbarRef,
    enabled: open && portalTarget !== null,
  });

  useEffect(() => {
    if (!open) return;
    setPortalTarget(anchorRef.current?.ownerDocument.body ?? null);
  }, [anchorRef, open]);

  useEffect(() => {
    if (!open) return;

    const listeningDocs = getListeningDocuments(anchorRef.current);
    if (listeningDocs.length === 0) return;

    const handlePointerDown = (event: Event) => {
      const target = event.target as Node | null;
      if (!target) return;
      if (toolbarRef.current?.contains(target)) return;
      if (isEventInsideRoot(target, anchorRef.current)) return;
      const targetElement = target as ElementLike;
      if (
        typeof targetElement.closest === 'function' &&
        targetElement.closest(TOOLBAR_EXEMPT_SELECTOR) !== null
      ) {
        return;
      }
      onClose();
    };

    const handleKeyDown = (event: Event) => {
      if ((event as KeyboardEvent).key === 'Escape') {
        onClose();
      }
    };

    for (const doc of listeningDocs) {
      doc.addEventListener('pointerdown', handlePointerDown, true);
      doc.addEventListener('keydown', handleKeyDown, true);
    }

    return () => {
      for (const doc of listeningDocs) {
        doc.removeEventListener('pointerdown', handlePointerDown, true);
        doc.removeEventListener('keydown', handleKeyDown, true);
      }
    };
  }, [anchorRef, open, onClose]);

  if (!open || !portalTarget) return null;

  const stopEventPropagation = (
    event: ReactPointerEvent<HTMLElement> | ReactMouseEvent<HTMLElement>
  ) => {
    event.stopPropagation();
  };

  return createPortal(
    <div
      ref={toolbarRef}
      role="toolbar"
      aria-label={ariaLabel}
      data-placement={position.placement}
      style={{ top: position.top, left: position.left }}
      onPointerDown={stopEventPropagation}
      onMouseDown={(event) => {
        event.stopPropagation();
        const tagName = (event.target as HTMLElement).tagName;
        if (tagName !== 'INPUT' && tagName !== 'SELECT' && tagName !== 'TEXTAREA') {
          event.preventDefault();
        }
      }}
      onClick={stopEventPropagation}
      className={cn(
        'group fixed z-[9999] flex w-max max-w-[calc(100vw-1rem)] flex-wrap items-center gap-1 rounded-md border border-neutral-700 bg-neutral-900 px-2 py-1.5 text-neutral-100 shadow-xl',
        className
      )}
    >
      {label ? (
        <>
          <span className={FLOATING_TOOLBAR_TITLE_CLASS}>{label}</span>
          {onDuplicate || onDelete ? (
            <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
          ) : null}
        </>
      ) : null}

      {children}

      {onDuplicate || onDelete ? (
        <>
          <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
          {onDuplicate ? (
            <button
              type="button"
              aria-label={label ? `Duplicate ${label}` : 'Duplicate block'}
              title="Duplicate"
              onClick={onDuplicate}
              className={FLOATING_TOOLBAR_ICON_BUTTON_CLASS}
            >
              <Copy aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
          {onDelete ? (
            <button
              type="button"
              aria-label={label ? `Delete ${label}` : 'Delete block'}
              title="Delete"
              onClick={onDelete}
              className={FLOATING_TOOLBAR_ICON_BUTTON_CLASS}
            >
              <Trash2 aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
        </>
      ) : null}
    </div>,
    portalTarget
  );
}
