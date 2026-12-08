import { type RefObject, useEffect, useRef } from 'react';
import { shouldActivateBlockOnClick } from '@/features/editor/utils/block-click-selection';

type UseBlockClickSelectionOptions = {
  /** Ref to the block content; the click guard attaches to its layout wrapper. */
  rootRef: RefObject<HTMLElement | null>;
  /**
   * Keeps the block selected and its toolbar open. Called on every click on the
   * block surface, including a repeat click on an already-selected block.
   */
  onActivate: () => void;
  /**
   * Also activates when the press lands on an inner control (a link or a
   * submit button). The click's default action is cancelled so selecting the
   * block never navigates or submits a form.
   */
  activateOnInteractive?: boolean;
  enabled?: boolean;
};

/**
 * Keeps a media block selected when its surface is clicked. Puck's canvas click
 * handler toggles the selection off on a second click, which would also close
 * the block toolbar and leave it unreachable until a sibling is selected. This
 * guard stops the click before Puck sees it and re-activates the block instead;
 * clicks on buttons, inputs, and links are left untouched unless the block opts
 * in with `activateOnInteractive`.
 *
 * The listener sits on the block's layout wrapper: it is inside Puck's
 * DraggableComponent (which owns the toggling click handler) but outside the
 * block content, so clicks on the block padding are covered too.
 */
export function useBlockClickSelection({
  rootRef,
  onActivate,
  activateOnInteractive = false,
  enabled = true,
}: UseBlockClickSelectionOptions) {
  const onActivateRef = useRef(onActivate);

  useEffect(() => {
    onActivateRef.current = onActivate;
  }, [onActivate]);

  useEffect(() => {
    if (!enabled) return;

    const root = rootRef.current;
    if (!root) return;

    const parent = root.parentElement;
    const hasPuckWrapper = parent?.hasAttribute('data-puck-component') ?? true;
    const surface = parent && !hasPuckWrapper ? parent : root;

    const handleClick = (event: MouseEvent) => {
      if (!shouldActivateBlockOnClick(event.target, { activateOnInteractive })) return;

      if (activateOnInteractive) {
        // Selecting a block that is itself a link or a submit button must not
        // navigate the canvas or submit the surrounding form.
        event.preventDefault();
      }

      // Stops Puck's click handler from toggling this block off (or, for a
      // nested block, selecting a parent) while the click stays in the block.
      event.stopPropagation();
      onActivateRef.current();
    };

    surface.addEventListener('click', handleClick);

    return () => {
      surface.removeEventListener('click', handleClick);
    };
  }, [activateOnInteractive, enabled, rootRef]);
}
