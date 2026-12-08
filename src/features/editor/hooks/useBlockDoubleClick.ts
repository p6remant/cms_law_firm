import { type RefObject, useEffect, useRef } from 'react';
import {
  getListeningDocuments,
  isEventInsideRoot,
  resolveDblClickTarget,
  shouldActivateInlineEditOnEvent,
  type ElementLike,
} from '@/features/editor/utils/inline-text-utils';

function resolveEventElement(target: unknown): ElementLike | null {
  if (!target || typeof target !== 'object') return null;

  const candidate = target as ElementLike;
  if (typeof candidate.closest === 'function') {
    return candidate;
  }

  const parentElement = (target as { parentElement?: ElementLike | null }).parentElement;
  return parentElement && typeof parentElement.closest === 'function' ? parentElement : null;
}

/**
 * Activates a block on double-click from a delegated listener on every document
 * Puck may render into. Delegation keeps the handler alive when Puck re-creates
 * the DraggableComponent wrapper, and only the innermost block claims the event
 * so nested slot blocks stay independent.
 */
export function useBlockDoubleClick(
  rootRef: RefObject<HTMLElement | null>,
  onActivate: () => void
) {
  const onActivateRef = useRef(onActivate);

  useEffect(() => {
    onActivateRef.current = onActivate;
  }, [onActivate]);

  useEffect(() => {
    const listeningDocs = getListeningDocuments(rootRef.current);
    if (listeningDocs.length === 0) return;

    const handleDblClick = (event: Event) => {
      if (!shouldActivateInlineEditOnEvent(event)) return;

      const liveRoot = rootRef.current;
      if (!liveRoot) return;

      const ourWrapper = resolveDblClickTarget(liveRoot);
      const eventElement = resolveEventElement(event.target);
      const eventWrapper = eventElement ? resolveDblClickTarget(eventElement) : null;

      const isOurWrapper = ourWrapper !== liveRoot && eventWrapper === ourWrapper;
      const targetNode = event.target as Node | null;
      const isInsideRoot = Boolean(targetNode && isEventInsideRoot(targetNode, liveRoot));

      if (!isInsideRoot && !isOurWrapper) return;

      event.stopPropagation();
      onActivateRef.current();
    };

    for (const doc of listeningDocs) {
      doc.addEventListener('dblclick', handleDblClick, true);
    }

    return () => {
      for (const doc of listeningDocs) {
        doc.removeEventListener('dblclick', handleDblClick, true);
      }
    };
  }, [rootRef]);
}
