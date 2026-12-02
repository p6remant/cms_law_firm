/**
 * Delegated navigation guard for the Puck editor canvas iframe document.
 *
 * Uses structural cross-realm checks instead of host `instanceof Element` / `HTMLElement`
 * because events dispatched inside Puck's iframe originate from the iframe's Window realm.
 */

export interface CanvasLinkNavigationAttempt {
  reason: 'click' | 'auxclick' | 'keydown';
  isNewTabAttempt: boolean;
  href: string | null;
}

export interface AttachCanvasLinkGuardOptions {
  onNewTabAttempt?: (attempt: CanvasLinkNavigationAttempt) => void;
}

interface CrossRealmTarget extends EventTarget {
  closest?: (selector: string) => Element | null;
  parentElement?: CrossRealmTarget | null;
  isContentEditable?: boolean;
}

const EDITABLE_FALLBACK_SELECTOR =
  '[contenteditable="true"], [contenteditable="plaintext-only"], [contenteditable=""], input, textarea, select';

function resolveTargetElement(target: EventTarget | null): CrossRealmTarget | null {
  if (!target || typeof target !== 'object') {
    return null;
  }

  const node = target as CrossRealmTarget;
  if (typeof node.closest === 'function') {
    return node;
  }

  // Clicks on text nodes inside an anchor report the Text node as event.target.
  if (node.parentElement && typeof node.parentElement.closest === 'function') {
    return node.parentElement;
  }

  return null;
}

/**
 * Finds the nearest enclosing `<a>` (HTML or SVG) for an event target across realms.
 */
export function findCanvasAnchorTarget(target: EventTarget | null): Element | null {
  const element = resolveTargetElement(target);
  return element?.closest?.('a') ?? null;
}

/**
 * Returns true when keyboard input should remain unintercepted (contentEditable or form controls).
 */
export function isEditableKeyboardTarget(target: EventTarget | null): boolean {
  const element = resolveTargetElement(target);
  if (!element || typeof element.closest !== 'function') {
    return false;
  }

  if (typeof element.isContentEditable === 'boolean') {
    if (element.isContentEditable) {
      return true;
    }
    return Boolean(element.closest('input, textarea, select'));
  }

  return Boolean(element.closest(EDITABLE_FALLBACK_SELECTOR));
}

/**
 * Detects explicit new-tab / new-window link activation gestures (middle-click or modifier-click).
 * Plain unmodified left-clicks (even on target="_blank") are not flagged because users click
 * links inside blocks simply to select the block.
 */
export function isNewTabNavigationGesture(
  event: Pick<MouseEvent, 'type' | 'button' | 'ctrlKey' | 'metaKey' | 'shiftKey'>
): boolean {
  if (event.type === 'auxclick') {
    return event.button === 1;
  }

  if (event.type === 'click') {
    return event.ctrlKey || event.metaKey || event.shiftKey;
  }

  return false;
}

/**
 * Attaches capture-phase click, auxclick, and Enter keydown guards to a canvas document.
 * Calls `preventDefault()` on anchor activations without calling `stopPropagation()` so
 * block selection, resize handles, and inline editing continue working normally.
 */
export function attachCanvasLinkNavigationGuard(
  doc: Document | null | undefined,
  options?: AttachCanvasLinkGuardOptions
): () => void {
  if (!doc) {
    return () => {};
  }

  const handleAnchorPointerEvent = (
    event: MouseEvent,
    reason: 'click' | 'auxclick',
    isNewTabAttempt: boolean
  ) => {
    const anchor = findCanvasAnchorTarget(event.target);
    if (!anchor) {
      return;
    }

    event.preventDefault();

    if (isNewTabAttempt) {
      options?.onNewTabAttempt?.({
        reason,
        isNewTabAttempt: true,
        href: anchor.getAttribute('href'),
      });
    }
  };

  const handleClick = (event: MouseEvent) => {
    handleAnchorPointerEvent(event, 'click', isNewTabNavigationGesture(event));
  };

  const handleAuxClick = (event: MouseEvent) => {
    handleAnchorPointerEvent(event, 'auxclick', event.button === 1);
  };

  const handleKeyDown = (event: KeyboardEvent) => {
    if (event.key !== 'Enter' || isEditableKeyboardTarget(event.target)) {
      return;
    }

    const anchor = findCanvasAnchorTarget(event.target);
    if (!anchor) {
      return;
    }

    event.preventDefault();
  };

  const listenerOptions: AddEventListenerOptions = { capture: true };

  doc.addEventListener('click', handleClick, listenerOptions);
  doc.addEventListener('auxclick', handleAuxClick, listenerOptions);
  doc.addEventListener('keydown', handleKeyDown, listenerOptions);

  return () => {
    doc.removeEventListener('click', handleClick, listenerOptions);
    doc.removeEventListener('auxclick', handleAuxClick, listenerOptions);
    doc.removeEventListener('keydown', handleKeyDown, listenerOptions);
  };
}
