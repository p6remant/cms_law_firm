import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Copy,
  CornerLeftUp,
  Trash2,
} from 'lucide-react';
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
import { useBlockToolbarActions } from '@/features/editor/hooks/useBlockToolbarActions';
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
  /**
   * Block node id. When set, the toolbar can wire Select parent and Move up/down
   * to the live Puck tree. Always pass a real id when using those actions —
   * an empty id crashes Puck's `getItemById` (reads `.data` on undefined).
   */
  componentId?: string;
  /** Arrow direction for the reorder buttons. Defaults to vertical. */
  moveAxis?: 'vertical' | 'horizontal';
  /**
   * When false, hides Move up/down even if `componentId` is set. Use for chrome
   * blocks that only need visibility / delete (e.g. Floating Contact).
   */
  showReorder?: boolean;
  /** When false, hides Duplicate even if `componentId` is set. Defaults to true. */
  showDuplicate?: boolean;
  /**
   * Extra block actions placed between the reorder buttons and Duplicate, so a
   * block can add state toggles without forking the toolbar.
   */
  extraActions?: ReactNode;
  onDuplicate?: () => void;
  onDelete?: () => void;
  children: ReactNode;
};

/**
 * Editor-only toolbar that floats above a media block, matching the inline text
 * toolbar chrome. It portals to the canvas document body, closes on Escape or a
 * pointer press outside the block, and ignores presses inside the media picker
 * or on resize handles so choosing media and resizing keep the toolbar open.
 *
 * Returns `null` before running any hooks when `open` is `false` so closed
 * toolbars on unselected blocks mount zero store selectors or DOM listeners.
 */
export function FloatingBlockToolbar(props: FloatingBlockToolbarProps) {
  if (!props.open) {
    return null;
  }

  return <OpenFloatingBlockToolbar {...props} />;
}

function OpenFloatingBlockToolbar({
  anchorRef,
  open,
  onClose,
  ariaLabel,
  className,
  label,
  componentId,
  moveAxis = 'vertical',
  showReorder = true,
  showDuplicate = true,
  extraActions,
  onDuplicate: onDuplicateProp,
  onDelete: onDeleteProp,
  children,
}: FloatingBlockToolbarProps) {
  const toolbarRef = useRef<HTMLDivElement>(null);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);
  const {
    canDuplicate,
    canDelete,
    duplicateBlock,
    deleteBlock,
    canMoveUp,
    canMoveDown,
    moveBlockUp,
    moveBlockDown,
    canSelectParent,
    parentLabel,
    selectParent,
  } = useBlockToolbarActions(componentId ?? '');
  const onDuplicate = !showDuplicate
    ? undefined
    : onDuplicateProp !== undefined
      ? onDuplicateProp
      : componentId && canDuplicate
        ? duplicateBlock
        : undefined;
  const onDelete =
    onDeleteProp !== undefined ? onDeleteProp : componentId && canDelete ? deleteBlock : undefined;
  const showMoveActions = Boolean(componentId) && showReorder;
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

  // Alt+Arrow reorders the selected block without leaving the toolbar/inputs.
  useEffect(() => {
    if (!open || !componentId) return;

    const doc = anchorRef.current?.ownerDocument;
    if (!doc) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (!event.altKey) return;

      const target = event.target as HTMLElement | null;
      const tagName = target?.tagName;
      if (
        tagName === 'INPUT' ||
        tagName === 'TEXTAREA' ||
        tagName === 'SELECT' ||
        target?.isContentEditable
      ) {
        return;
      }

      if (event.key === 'ArrowUp' && canMoveUp) {
        event.preventDefault();
        moveBlockUp();
      } else if (event.key === 'ArrowDown' && canMoveDown) {
        event.preventDefault();
        moveBlockDown();
      } else if (moveAxis === 'horizontal' && event.key === 'ArrowLeft' && canMoveUp) {
        event.preventDefault();
        moveBlockUp();
      } else if (moveAxis === 'horizontal' && event.key === 'ArrowRight' && canMoveDown) {
        event.preventDefault();
        moveBlockDown();
      }
    };

    doc.addEventListener('keydown', handleKeyDown, true);
    return () => {
      doc.removeEventListener('keydown', handleKeyDown, true);
    };
  }, [anchorRef, canMoveDown, canMoveUp, componentId, moveAxis, moveBlockDown, moveBlockUp, open]);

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
      {label || canSelectParent ? (
        <>
          {label ? <span className={FLOATING_TOOLBAR_TITLE_CLASS}>{label}</span> : null}
          {canSelectParent ? (
            <button
              type="button"
              aria-label={parentLabel ? `Select parent ${parentLabel}` : 'Select parent block'}
              title={parentLabel ? `Select parent (${parentLabel})` : 'Select parent'}
              onClick={selectParent}
              className={FLOATING_TOOLBAR_ICON_BUTTON_CLASS}
            >
              <CornerLeftUp aria-hidden="true" className="h-4 w-4" />
            </button>
          ) : null}
          {componentId || onDuplicate || onDelete ? (
            <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
          ) : null}
        </>
      ) : null}

      {children}

      {componentId || extraActions || onDuplicate || onDelete ? (
        <>
          <span aria-hidden="true" className={FLOATING_TOOLBAR_DIVIDER_CLASS} />
          {showMoveActions ? (
            <>
              <button
                type="button"
                aria-label={moveAxis === 'horizontal' ? 'Move block left' : 'Move block up'}
                title={moveAxis === 'horizontal' ? 'Move left (Alt+←)' : 'Move up (Alt+↑)'}
                disabled={!canMoveUp}
                onClick={moveBlockUp}
                className={cn(
                  FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
                  'disabled:cursor-not-allowed disabled:opacity-40'
                )}
              >
                {moveAxis === 'horizontal' ? (
                  <ArrowLeft aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <ArrowUp aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
              <button
                type="button"
                aria-label={moveAxis === 'horizontal' ? 'Move block right' : 'Move block down'}
                title={moveAxis === 'horizontal' ? 'Move right (Alt+→)' : 'Move down (Alt+↓)'}
                disabled={!canMoveDown}
                onClick={moveBlockDown}
                className={cn(
                  FLOATING_TOOLBAR_ICON_BUTTON_CLASS,
                  'disabled:cursor-not-allowed disabled:opacity-40'
                )}
              >
                {moveAxis === 'horizontal' ? (
                  <ArrowRight aria-hidden="true" className="h-4 w-4" />
                ) : (
                  <ArrowDown aria-hidden="true" className="h-4 w-4" />
                )}
              </button>
            </>
          ) : null}
          {extraActions}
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
