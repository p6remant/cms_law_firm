import { useEffect } from 'react';
import { useGetPuck } from '@puckeditor/core';
import { hasMediaDragPayload, readMediaDragPayload } from '@/features/media/drag';
import {
  insertMediaBlock,
  resolveDropAxis,
  resolveDropIndex,
  type DropRect,
} from '@/features/editor/utils/media-drop';

/** Applied to the slot under the pointer while a media card is being dragged. */
const DROP_TARGET_CLASS = 'cms-media-drop-target';

function toDropRect(rect: DOMRect): DropRect {
  return { top: rect.top, bottom: rect.bottom, left: rect.left, right: rect.right };
}

function findDropZone(target: EventTarget | null): HTMLElement | null {
  if (!target || typeof (target as Element).closest !== 'function') {
    return null;
  }

  return (target as Element).closest<HTMLElement>('[data-puck-dropzone]');
}

/**
 * Native drag-and-drop bridge between the Media panel and the canvas slots.
 *
 * The panel writes a media payload on `dragstart`; this layer accepts it over
 * the nearest `[data-puck-dropzone]`, outlines that slot, and on drop inserts a
 * matching Image Box or Video Box at the pointer position.
 */
export function MediaDropLayer({ document }: { document?: Document | null }) {
  const getPuck = useGetPuck();

  useEffect(() => {
    const hostDocument = globalThis.document;
    const documents = [document, hostDocument].filter((candidate): candidate is Document =>
      Boolean(candidate)
    );
    const uniqueDocuments = documents.filter(
      (candidate, index) => documents.indexOf(candidate) === index
    );
    if (uniqueDocuments.length === 0) {
      return;
    }

    let highlighted: HTMLElement | null = null;
    let lastTarget: EventTarget | null = null;
    let lastZone: HTMLElement | null = null;

    const clearHighlight = () => {
      highlighted?.classList.remove(DROP_TARGET_CLASS);
      highlighted = null;
    };

    const resetDragCache = () => {
      lastTarget = null;
      lastZone = null;
    };

    const handleDragOver = (event: DragEvent) => {
      if (!hasMediaDragPayload(event.dataTransfer)) {
        return;
      }

      const zone = event.target === lastTarget ? lastZone : findDropZone(event.target);
      lastTarget = event.target;
      lastZone = zone;

      if (!zone) {
        clearHighlight();
        return;
      }

      // Required for the drop to fire.
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = 'copy';
      }

      if (highlighted !== zone) {
        clearHighlight();
        zone.classList.add(DROP_TARGET_CLASS);
        highlighted = zone;
      }
    };

    const handleDragLeave = (event: DragEvent) => {
      if (!highlighted) {
        return;
      }

      const next = event.relatedTarget;
      if (next instanceof Node && highlighted.contains(next)) {
        return;
      }

      clearHighlight();
      resetDragCache();
    };

    // A drag cancelled outside the canvas (Escape, drop on the sidebar) never
    // reaches the drop handler, so the outline is cleared here too.
    const handleDragEnd = () => {
      clearHighlight();
      resetDragCache();
    };

    const handleDrop = (event: DragEvent) => {
      const payload = readMediaDragPayload(event.dataTransfer);
      const zone = findDropZone(event.target);
      clearHighlight();
      resetDragCache();

      if (!payload || !zone) {
        return;
      }

      const zoneId = zone.getAttribute('data-puck-dropzone');
      if (!zoneId) {
        return;
      }

      event.preventDefault();

      const children = Array.from(
        zone.querySelectorAll<HTMLElement>(':scope > [data-puck-component]')
      );
      const view = zone.ownerDocument.defaultView;
      const style = view ? view.getComputedStyle(zone) : null;
      const axis = resolveDropAxis({
        display: style?.display ?? 'block',
        flexDirection: style?.flexDirection ?? 'row',
        flexWrap: style?.flexWrap ?? 'nowrap',
      });
      const index = resolveDropIndex({
        axis,
        pointer: { x: event.clientX, y: event.clientY },
        children: children.map((child) => toDropRect(child.getBoundingClientRect())),
      });

      insertMediaBlock(getPuck, payload, zoneId, index);
    };

    const cleanups = uniqueDocuments.flatMap((doc) => {
      doc.addEventListener('dragover', handleDragOver, true);
      doc.addEventListener('dragleave', handleDragLeave, true);
      doc.addEventListener('drop', handleDrop, true);
      doc.addEventListener('dragend', handleDragEnd, true);

      return [
        () => {
          doc.removeEventListener('dragover', handleDragOver, true);
        },
        () => {
          doc.removeEventListener('dragleave', handleDragLeave, true);
        },
        () => {
          doc.removeEventListener('drop', handleDrop, true);
        },
        () => {
          doc.removeEventListener('dragend', handleDragEnd, true);
        },
      ];
    });

    return () => {
      clearHighlight();
      resetDragCache();
      for (const cleanup of cleanups) {
        cleanup();
      }
    };
  }, [document, getPuck]);

  return null;
}
