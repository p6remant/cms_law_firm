import { type ReactNode, type RefObject, useRef } from 'react';
import { useAnchoredPopover } from '@/features/editor/hooks/useAnchoredPopover';
import { cn } from '@/lib/utils';

type ToolbarPopoverProps = {
  /** Toolbar button the popover points at. */
  triggerRef: RefObject<HTMLElement | null>;
  open: boolean;
  /** Accessible name for the dialog. */
  label: string;
  /** Preferred width in pixels; capped by the canvas viewport. */
  width?: number;
  className?: string;
  children: ReactNode;
};

/**
 * Popover used by every block toolbar. It is viewport-clamped by
 * {@link useAnchoredPopover}, so opening it near the top or bottom of the canvas
 * flips it to the side with room instead of rendering it off-screen.
 *
 * It renders inside the toolbar subtree on purpose: the toolbar's outside-click
 * handler and its "presses on inputs keep the panel open" behaviour keep working
 * without extra exemptions.
 */
export function ToolbarPopover({
  triggerRef,
  open,
  label,
  width = 300,
  className,
  children,
}: ToolbarPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);
  const position = useAnchoredPopover({
    triggerRef,
    popoverRef,
    enabled: open,
    preferredWidth: width,
  });

  if (!open) return null;

  return (
    <div
      ref={popoverRef}
      role="dialog"
      aria-label={label}
      data-placement={position.placement}
      style={{
        top: position.top,
        left: position.left,
        width: position.width,
        maxHeight: position.maxHeight > 0 ? position.maxHeight : undefined,
        visibility: position.ready ? 'visible' : 'hidden',
      }}
      onClick={(event) => {
        event.stopPropagation();
      }}
      className={cn(
        'fixed z-50 overflow-y-auto rounded-md border border-neutral-700 bg-neutral-900 p-3 shadow-xl',
        className
      )}
    >
      {children}
    </div>
  );
}
