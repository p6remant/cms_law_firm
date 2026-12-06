import {
  type ClipboardEvent as ReactClipboardEvent,
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import { type PuckContext, useGetPuck } from '@puckeditor/core';
import { createPortal } from 'react-dom';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { InlineTextToolbar } from '@/features/editor/components/InlineTextToolbar';
import { getTextAlignClass } from '@/features/editor/config/field-options';
import type { TextAlign, TextProps } from '@/features/editor/types';
import { resolveBlockAlignment } from '@/features/editor/utils/layout-utils';
import {
  clampFontSizePx,
  computeToolbarPosition,
  getListeningDocuments,
  hasInlineHtmlChanged,
  isEventInsideRoot,
  MIN_FONT_SIZE_PX,
  normalizeLinkUrl,
  resolveDblClickTarget,
  resolveFontSizeNumber,
  resolvePublicTextRenderState,
  sanitizeInlineHtml,
  sanitizePastedHtml,
  shouldActivateInlineEditOnEvent,
  type ElementLike,
  type ToolbarPosition,
} from '@/features/editor/utils/inline-text-utils';
import {
  type ActiveToolbarFormats,
  BLOCK_FORMAT_OPTIONS,
  commitFontSizeDraft,
  detectActiveFormats,
  stepFontSizePreset,
  type TextStyleVariant,
} from '@/features/editor/utils/inline-toolbar-utils';
import { cn } from '@/lib/utils';

type InlineTextBlockProps = TextProps & {
  id: string;
  puck: PuckContext;
  contentPropName?: 'content' | 'richtext';
};

const INITIAL_TOOLBAR_POSITION: ToolbarPosition = {
  top: -9999,
  left: -9999,
  placement: 'above',
};

function runRichTextCommand(doc: Document, command: string, value?: string): boolean {
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  const execFn = doc.execCommand.bind(doc);
  // eslint-disable-next-line @typescript-eslint/no-deprecated
  return execFn(command, false, value);
}

function wrapRangeWithTag(range: Range, tagName: string, attrs?: Record<string, string>) {
  const doc = range.commonAncestorContainer.ownerDocument ?? document;
  const el = doc.createElement(tagName);
  if (attrs) {
    for (const [key, val] of Object.entries(attrs)) {
      el.setAttribute(key, val);
    }
  }
  const contents = range.extractContents();
  el.appendChild(contents);
  range.insertNode(el);
  range.selectNodeContents(el);
}

function insertPlainText(doc: Document, text: string) {
  const selection = doc.getSelection();
  if (!selection || selection.rangeCount === 0) return;

  const range = selection.getRangeAt(0);
  range.deleteContents();

  const fragment = doc.createDocumentFragment();
  text.split(/\r?\n/).forEach((line, index) => {
    if (index > 0) {
      fragment.appendChild(doc.createElement('br'));
    }
    fragment.appendChild(doc.createTextNode(line));
  });

  const lastNode = fragment.lastChild;
  range.insertNode(fragment);

  if (lastNode) {
    range.setStartAfter(lastNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }
}

function insertHtmlAtSelection(
  doc: Document,
  editableEl: HTMLDivElement,
  html: string,
  plain: string
) {
  const beforeHtml = editableEl.innerHTML;
  const executed = runRichTextCommand(doc, 'insertHTML', html);
  if (executed && editableEl.innerHTML !== beforeHtml) return;

  const selection = doc.getSelection();
  if (!selection || selection.rangeCount === 0) {
    editableEl.appendChild(doc.createTextNode(plain));
    return;
  }

  const range = selection.getRangeAt(0);
  range.deleteContents();
  const fragment = range.createContextualFragment(html);
  const lastNode = fragment.lastChild;
  range.insertNode(fragment);

  if (lastNode) {
    range.setStartAfter(lastNode);
    range.collapse(true);
    selection.removeAllRanges();
    selection.addRange(range);
  }
}

function resolveFontFamily(fontFamily?: string): string | undefined {
  const trimmed = typeof fontFamily === 'string' ? fontFamily.trim() : '';
  return trimmed.length > 0 ? trimmed : undefined;
}

function resolveEventElement(target: unknown): ElementLike | null {
  if (!target || typeof target !== 'object') return null;

  const candidate = target as ElementLike;
  if (typeof candidate.closest === 'function') {
    return candidate;
  }

  const parentElement = (target as { parentElement?: ElementLike | null }).parentElement;
  return parentElement && typeof parentElement.closest === 'function' ? parentElement : null;
}

function InlineTextEditor({
  id,
  content,
  contentPropName = 'content',
  size,
  align,
  fontSizePx,
  fontSizeRem,
  color,
  fontFamily,
  layout,
}: Omit<InlineTextBlockProps, 'puck'>) {
  const getPuck = useGetPuck();
  const rootRef = useRef<HTMLDivElement>(null);
  const editableRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const persistedContentRef = useRef(content);
  const lastRecordedContentRef = useRef(content);

  const [isEditingInline, setIsEditingInline] = useState(false);
  const [toolbarPosition, setToolbarPosition] = useState<ToolbarPosition>(INITIAL_TOOLBAR_POSITION);
  const [portalTarget, setPortalTarget] = useState<HTMLElement | null>(null);

  useEffect(() => {
    setPortalTarget(rootRef.current?.ownerDocument.body ?? null);
  }, []);

  useEffect(() => {
    persistedContentRef.current = content;
    if (!isEditingInline) {
      lastRecordedContentRef.current = content;
    }
  }, [content, isEditingInline]);

  // Local optimistic overrides while editing inline so UI responds instantaneously
  const [draftFontSize, setDraftFontSize] = useState<string | null>(null);
  const [optimisticFontSizePx, setOptimisticFontSizePx] = useState<number | null>(null);
  const [optimisticAlign, setOptimisticAlign] = useState<TextAlign | null>(null);
  const [optimisticColor, setOptimisticColor] = useState<string | null>(null);

  const activeFontSizePx =
    optimisticFontSizePx ?? resolveFontSizeNumber(size, fontSizePx, fontSizeRem);
  const displayedFontSize = draftFontSize ?? String(activeFontSizePx);
  const activeAlign = resolveBlockAlignment(optimisticAlign ?? align);
  const activeColor = optimisticColor ?? color;
  const resolvedFontFamily = resolveFontFamily(fontFamily);

  const [activeFormats, setActiveFormats] = useState<ActiveToolbarFormats>(() =>
    detectActiveFormats({
      fallbackFontSizePx: activeFontSizePx,
      fallbackColor: activeColor,
    })
  );

  const syncActiveFormats = useCallback(
    (overrides?: { fallbackFontSizePx?: number; fallbackColor?: string | null }) => {
      const editableEl = editableRef.current;
      if (!editableEl) return;

      const doc = editableEl.ownerDocument;
      setActiveFormats(
        detectActiveFormats({
          doc,
          editableEl,
          selection: doc.getSelection(),
          fallbackFontSizePx: overrides?.fallbackFontSizePx ?? activeFontSizePx,
          fallbackColor: overrides?.fallbackColor ?? activeColor,
        })
      );
    },
    [activeColor, activeFontSizePx]
  );

  const syncActiveFormatsRef = useRef(syncActiveFormats);
  useEffect(() => {
    syncActiveFormatsRef.current = syncActiveFormats;
  }, [syncActiveFormats]);

  const commitProps = useCallback(
    (partialProps: Partial<TextProps> & { richtext?: string }, recordHistory: boolean) => {
      const livePuck = getPuck();
      const liveSelector = livePuck.getSelectorForId(id);
      const liveItem = liveSelector ? livePuck.getItemById(id) : undefined;
      if (!liveSelector || !liveItem) return;

      livePuck.dispatch({
        type: 'replace',
        destinationIndex: liveSelector.index,
        destinationZone: liveSelector.zone,
        data: {
          ...liveItem,
          // eslint-disable-next-line @typescript-eslint/no-unsafe-assignment
          props: {
            ...liveItem.props,
            ...partialProps,
          },
        },
        recordHistory,
      });
    },
    [getPuck, id]
  );

  const commitCurrentHtml = useCallback(
    (recordHistory: boolean) => {
      const editableEl = editableRef.current;
      if (!editableEl) return;

      const nextHtml = sanitizeInlineHtml(editableEl.innerHTML);
      const baseline = recordHistory ? lastRecordedContentRef.current : persistedContentRef.current;
      if (hasInlineHtmlChanged(nextHtml, baseline)) {
        commitProps({ [contentPropName]: nextHtml }, recordHistory);
        if (recordHistory) {
          lastRecordedContentRef.current = nextHtml;
        }
      }
    },
    [commitProps, contentPropName]
  );

  const commitCurrentHtmlRef = useRef(commitCurrentHtml);
  useEffect(() => {
    commitCurrentHtmlRef.current = commitCurrentHtml;
  }, [commitCurrentHtml]);

  const saveSelection = useCallback(() => {
    const editableEl = editableRef.current;
    const doc = editableEl?.ownerDocument;
    const selection = doc?.getSelection();
    if (!editableEl || !selection || selection.rangeCount === 0) return;

    const range = selection.getRangeAt(0);
    if (editableEl.contains(range.commonAncestorContainer)) {
      savedRangeRef.current = range.cloneRange();
    }
  }, []);

  const exitInlineEditing = useCallback((recordHistory: boolean) => {
    commitCurrentHtmlRef.current(recordHistory);
    setIsEditingInline(false);
    savedRangeRef.current = null;
    setOptimisticFontSizePx(null);
    setOptimisticAlign(null);
    setOptimisticColor(null);
    setDraftFontSize(null);
  }, []);

  const exitInlineEditingRef = useRef(exitInlineEditing);
  useEffect(() => {
    exitInlineEditingRef.current = exitInlineEditing;
  }, [exitInlineEditing]);

  const restoreSelectionOrSelectAll = (selectAllIfEmpty: boolean): Range | null => {
    const editableEl = editableRef.current;
    const doc = editableEl?.ownerDocument;
    const selection = doc?.getSelection();
    if (!editableEl || !doc || !selection) return null;

    editableEl.focus();
    const saved = savedRangeRef.current;
    if (saved && editableEl.contains(saved.commonAncestorContainer)) {
      selection.removeAllRanges();
      selection.addRange(saved);
    }

    if (selection.rangeCount === 0 || (selectAllIfEmpty && selection.isCollapsed)) {
      const range = doc.createRange();
      range.selectNodeContents(editableEl);
      selection.removeAllRanges();
      selection.addRange(range);
      savedRangeRef.current = range.cloneRange();
      return range;
    }

    return selection.getRangeAt(0);
  };

  const applyInlineFormat = (
    command: 'bold' | 'italic' | 'underline' | 'strikeThrough',
    fallbackTag: string
  ) => {
    const editableEl = editableRef.current;
    if (!editableEl) return;

    const range = restoreSelectionOrSelectAll(true);
    const beforeHtml = editableEl.innerHTML;
    const executed = runRichTextCommand(editableEl.ownerDocument, command);

    if ((!executed || editableEl.innerHTML === beforeHtml) && range && !range.collapsed) {
      wrapRangeWithTag(range, fallbackTag);
    }

    saveSelection();
    syncActiveFormats();
    commitCurrentHtml(true);
  };

  const applyListFormat = (
    command: 'insertUnorderedList' | 'insertOrderedList',
    listTag: 'ul' | 'ol'
  ) => {
    const editableEl = editableRef.current;
    if (!editableEl) return;

    const range = restoreSelectionOrSelectAll(true);
    const beforeHtml = editableEl.innerHTML;
    const executed = runRichTextCommand(editableEl.ownerDocument, command);

    if ((!executed || editableEl.innerHTML === beforeHtml) && range) {
      const doc = editableEl.ownerDocument;
      const list = doc.createElement(listTag);
      const item = doc.createElement('li');
      item.appendChild(range.extractContents());
      list.appendChild(item);
      range.insertNode(list);
      range.selectNodeContents(item);
    }

    saveSelection();
    syncActiveFormats();
    commitCurrentHtml(true);
  };

  // Enter inline editing on double-click. Delegated on the document so the handler
  // survives Puck re-creating the DraggableComponent wrapper around this block.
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

      // Only the innermost Text block should claim the double-click. Comparing the
      // event's closest DraggableComponent with ours keeps nested slot blocks separate.
      const isOurWrapper = ourWrapper !== liveRoot && eventWrapper === ourWrapper;
      const targetNode = event.target as Node | null;
      const isInsideRoot = Boolean(targetNode && liveRoot.contains(targetNode));

      if (!isInsideRoot && !isOurWrapper) return;

      event.stopPropagation();

      const livePuck = getPuck();
      const liveSelector = livePuck.getSelectorForId(id);
      if (liveSelector) {
        const currentSelector = livePuck.appState.ui.itemSelector;
        const isAlreadySelected =
          currentSelector?.index === liveSelector.index &&
          currentSelector.zone === liveSelector.zone;
        if (!isAlreadySelected) {
          livePuck.dispatch({
            type: 'setUi',
            ui: { itemSelector: liveSelector },
            recordHistory: false,
          });
        }
      }

      setIsEditingInline(true);
    };

    for (const doc of listeningDocs) {
      doc.addEventListener('dblclick', handleDblClick, true);
    }

    return () => {
      for (const doc of listeningDocs) {
        doc.removeEventListener('dblclick', handleDblClick, true);
      }
    };
  }, [getPuck, id]);

  // Focus editable element when entering inline mode, track selection, and close on outside click
  useEffect(() => {
    if (!isEditingInline) return;

    const editableEl = editableRef.current;
    if (editableEl) {
      editableEl.innerHTML = sanitizeInlineHtml(persistedContentRef.current);
      editableEl.focus();
      const doc = editableEl.ownerDocument;
      const selection = doc.getSelection();
      if (selection) {
        const range = doc.createRange();
        range.selectNodeContents(editableEl);
        range.collapse(false);
        selection.removeAllRanges();
        selection.addRange(range);
        savedRangeRef.current = range.cloneRange();
      }
      syncActiveFormatsRef.current();
    }

    const editableDoc = editableEl?.ownerDocument;
    const handleSelectionChange = () => {
      saveSelection();
      syncActiveFormatsRef.current();
    };
    editableDoc?.addEventListener('selectionchange', handleSelectionChange);

    const listeningDocs = getListeningDocuments(rootRef.current);
    const handleOutsidePointerDown = (event: Event) => {
      const target = (event as PointerEvent).target;
      if (isEventInsideRoot(target, rootRef.current)) {
        return;
      }
      // The toolbar is portaled to the document body, so it is outside the block root.
      if (target && toolbarRef.current?.contains(target as Node)) {
        return;
      }
      exitInlineEditingRef.current(true);
    };

    for (const doc of listeningDocs) {
      doc.addEventListener('pointerdown', handleOutsidePointerDown, true);
    }

    return () => {
      editableDoc?.removeEventListener('selectionchange', handleSelectionChange);
      for (const doc of listeningDocs) {
        doc.removeEventListener('pointerdown', handleOutsidePointerDown, true);
      }
    };
  }, [isEditingInline, saveSelection]);

  // Keep the floating toolbar anchored above the block, clamped and flipped when needed
  useLayoutEffect(() => {
    if (!isEditingInline) return;

    const anchorEl = rootRef.current;
    if (!anchorEl) return;

    const view = anchorEl.ownerDocument.defaultView;
    const requestFrame = view?.requestAnimationFrame.bind(view) ?? requestAnimationFrame;
    const cancelFrame = view?.cancelAnimationFrame.bind(view) ?? cancelAnimationFrame;
    let frame = 0;

    const update = () => {
      const toolbarEl = toolbarRef.current;
      if (!toolbarEl) return;

      const anchorRect = anchorEl.getBoundingClientRect();
      const toolbarRect = toolbarEl.getBoundingClientRect();
      const viewportWidth = view?.innerWidth ?? anchorEl.ownerDocument.documentElement.clientWidth;
      const viewportHeight =
        view?.innerHeight ?? anchorEl.ownerDocument.documentElement.clientHeight;

      const next = computeToolbarPosition({
        anchorTop: anchorRect.top,
        anchorBottom: anchorRect.bottom,
        anchorLeft: anchorRect.left,
        anchorWidth: anchorRect.width,
        toolbarWidth: toolbarRect.width,
        toolbarHeight: toolbarRect.height,
        viewportWidth,
        viewportHeight,
      });

      setToolbarPosition((prev) =>
        prev.top === next.top && prev.left === next.left && prev.placement === next.placement
          ? prev
          : next
      );
    };

    const schedule = () => {
      cancelFrame(frame);
      frame = requestFrame(update);
    };

    update();

    const listeningDocs = getListeningDocuments(anchorEl);
    for (const doc of listeningDocs) {
      doc.addEventListener('scroll', schedule, true);
    }
    view?.addEventListener('resize', schedule);

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(schedule) : null;
    resizeObserver?.observe(anchorEl);
    if (toolbarRef.current) {
      resizeObserver?.observe(toolbarRef.current);
    }

    return () => {
      cancelFrame(frame);
      for (const doc of listeningDocs) {
        doc.removeEventListener('scroll', schedule, true);
      }
      view?.removeEventListener('resize', schedule);
      resizeObserver?.disconnect();
    };
  }, [isEditingInline]);

  const handleEditableKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      e.preventDefault();
      exitInlineEditing(true);
    }
  };

  const handlePaste = (event: ReactClipboardEvent<HTMLDivElement>) => {
    const editableEl = editableRef.current;
    const clipboard = event.clipboardData;
    if (!editableEl) return;

    event.preventDefault();

    const plainText = clipboard.getData('text/plain');
    const html = clipboard.getData('text/html');
    const forcePlainText = !html;

    if (forcePlainText) {
      insertPlainText(editableEl.ownerDocument, plainText);
    } else {
      insertHtmlAtSelection(
        editableEl.ownerDocument,
        editableEl,
        sanitizePastedHtml(html),
        plainText
      );
    }

    saveSelection();
    syncActiveFormats();
    commitCurrentHtml(false);
  };

  const handleApplyLink = (rawUrl: string) => {
    const editableEl = editableRef.current;
    const normalized = normalizeLinkUrl(rawUrl);
    if (!editableEl || !normalized) return;

    const range = restoreSelectionOrSelectAll(true);
    const beforeHtml = editableEl.innerHTML;
    const executed = runRichTextCommand(editableEl.ownerDocument, 'createLink', normalized);

    if ((!executed || editableEl.innerHTML === beforeHtml) && range && !range.collapsed) {
      wrapRangeWithTag(range, 'a', { href: normalized });
    }

    saveSelection();
    syncActiveFormats();
    commitCurrentHtml(true);
  };

  const handleUnlink = () => {
    const editableEl = editableRef.current;
    if (!editableEl) return;

    const doc = editableEl.ownerDocument;
    restoreSelectionOrSelectAll(false);
    const beforeHtml = editableEl.innerHTML;
    const executed = runRichTextCommand(doc, 'unlink');

    if (!executed || editableEl.innerHTML === beforeHtml) {
      const selection = doc.getSelection();
      let node: Node | null =
        selection?.anchorNode ??
        (selection && selection.rangeCount > 0
          ? selection.getRangeAt(0).commonAncestorContainer
          : null);
      while (node && node !== editableEl) {
        if (node.nodeType === 1 && (node as Element).tagName.toLowerCase() === 'a') {
          const parent = node.parentNode;
          if (parent) {
            while (node.firstChild) {
              parent.insertBefore(node.firstChild, node);
            }
            parent.removeChild(node);
          }
          break;
        }
        node = node.parentNode;
      }
    }

    saveSelection();
    syncActiveFormats();
    commitCurrentHtml(true);
  };

  const handleColorApply = (nextColor: string) => {
    const editableEl = editableRef.current;
    const doc = editableEl?.ownerDocument;
    const selection = doc?.getSelection();
    const hasSelection = Boolean(selection && !selection.isCollapsed);

    if (editableEl && doc && hasSelection) {
      const range = restoreSelectionOrSelectAll(false);
      const beforeHtml = editableEl.innerHTML;
      const executed = runRichTextCommand(doc, 'foreColor', nextColor);
      if ((!executed || editableEl.innerHTML === beforeHtml) && range && !range.collapsed) {
        wrapRangeWithTag(range, 'span', { style: `color: ${nextColor}` });
      }
      saveSelection();
      syncActiveFormats();
      commitCurrentHtml(true);
    } else {
      setOptimisticColor(nextColor);
      commitProps({ color: nextColor }, true);
      syncActiveFormats({ fallbackColor: nextColor });
    }
  };

  const handleAlignChange = (nextAlign: TextAlign) => {
    setOptimisticAlign(nextAlign);
    commitProps({ align: nextAlign }, true);
  };

  const applyFontSizePx = (raw: string | number) => {
    setDraftFontSize(null);
    const nextPx =
      typeof raw === 'number' ? clampFontSizePx(raw) : commitFontSizeDraft(raw, activeFontSizePx);
    setOptimisticFontSizePx(nextPx);
    if (nextPx !== activeFontSizePx) {
      commitProps({ fontSizePx: nextPx }, true);
    }
    syncActiveFormats({ fallbackFontSizePx: nextPx });
  };

  const handleFontSizeInput = (raw: string) => {
    setDraftFontSize(raw);
    const parsed = Number.parseInt(raw, 10);
    if (!Number.isNaN(parsed) && parsed >= MIN_FONT_SIZE_PX) {
      const clamped = clampFontSizePx(parsed);
      setOptimisticFontSizePx(clamped);
      commitProps({ fontSizePx: clamped }, false);
      syncActiveFormats({ fallbackFontSizePx: clamped });
    }
  };

  const handleFontSizeCommit = (raw?: string) => {
    applyFontSizePx(raw ?? displayedFontSize);
  };

  const handleFontSizeStep = (direction: 'up' | 'down') => {
    const nextPx = stepFontSizePreset(activeFontSizePx, direction);
    setDraftFontSize(null);
    setOptimisticFontSizePx(nextPx);
    commitProps({ fontSizePx: nextPx }, false);
    syncActiveFormats({ fallbackFontSizePx: nextPx });
  };

  const handleStyleVariantChange = (variant: TextStyleVariant) => {
    const option = BLOCK_FORMAT_OPTIONS.find((item) => item.value === variant);
    if (!option) return;

    const editableEl = editableRef.current;
    if (editableEl) {
      restoreSelectionOrSelectAll(true);
      runRichTextCommand(editableEl.ownerDocument, 'formatBlock', `<${option.tag}>`);
      saveSelection();
      const nextHtml = sanitizeInlineHtml(editableEl.innerHTML);
      setOptimisticFontSizePx(option.defaultPx);
      setDraftFontSize(null);
      commitProps({ [contentPropName]: nextHtml, fontSizePx: option.defaultPx }, true);
      lastRecordedContentRef.current = nextHtml;
      syncActiveFormats({ fallbackFontSizePx: option.defaultPx });
    }
  };

  return (
    <BlockLayout layout={layout}>
      <div
        ref={rootRef}
        data-inline-text-editing={isEditingInline ? 'true' : undefined}
        className="relative block w-full"
      >
        {isEditingInline &&
          portalTarget &&
          createPortal(
            <InlineTextToolbar
              toolbarRef={toolbarRef}
              position={toolbarPosition}
              activeFormats={activeFormats}
              activeAlign={activeAlign}
              activeColor={activeColor ?? ''}
              activeFontSizePx={activeFontSizePx}
              displayedFontSize={displayedFontSize}
              onSaveSelection={saveSelection}
              onFormat={applyInlineFormat}
              onList={applyListFormat}
              onAlignChange={handleAlignChange}
              onStyleVariantChange={handleStyleVariantChange}
              onColorApply={handleColorApply}
              onFontSizeInput={handleFontSizeInput}
              onFontSizeCommit={handleFontSizeCommit}
              onFontSizeStep={handleFontSizeStep}
              onApplyLink={handleApplyLink}
              onUnlink={handleUnlink}
            />,
            portalTarget
          )}

        {isEditingInline ? (
          <div
            ref={editableRef}
            contentEditable
            suppressContentEditableWarning
            data-inline-text-editable="true"
            onPointerDown={(event) => {
              event.stopPropagation();
            }}
            onMouseDown={(event) => {
              event.stopPropagation();
            }}
            onClick={(event) => {
              event.stopPropagation();
            }}
            onKeyDown={handleEditableKeyDown}
            onPaste={handlePaste}
            onMouseUp={() => {
              saveSelection();
              syncActiveFormats();
            }}
            onKeyUp={() => {
              saveSelection();
              syncActiveFormats();
            }}
            onInput={() => {
              commitCurrentHtml(false);
              syncActiveFormats();
            }}
            style={{
              fontSize: `${String(activeFontSizePx)}px`,
              color: activeColor || undefined,
              fontFamily: resolvedFontFamily,
            }}
            className={cn(
              'cms-inline-text block w-full rounded-xs px-1 leading-7 text-slate-700 ring-1 ring-sky-500 outline-none',
              getTextAlignClass(activeAlign)
            )}
          />
        ) : (
          (() => {
            const previewRenderState = resolvePublicTextRenderState({
              content,
              size,
              fontSizePx: activeFontSizePx,
              fontSizeRem,
              align: activeAlign,
              color: activeColor,
              fontFamily: resolvedFontFamily,
            });

            return (
              <div
                style={{
                  fontSize: `${String(previewRenderState.fontSizePx)}px`,
                  color: previewRenderState.color,
                  fontFamily: previewRenderState.fontFamily,
                }}
                className={cn(
                  'cms-inline-text block w-full leading-7 text-slate-700',
                  getTextAlignClass(previewRenderState.align)
                )}
                {...(previewRenderState.mode === 'html'
                  ? { dangerouslySetInnerHTML: { __html: previewRenderState.html } }
                  : { children: previewRenderState.text })}
              />
            );
          })()
        )}
      </div>
    </BlockLayout>
  );
}

/**
 * Renders Text blocks cleanly on the public site and enables double-click rich inline
 * formatting + resize properties in the Puck editor (never activating on hover).
 */
export function InlineTextBlock({ puck, ...props }: InlineTextBlockProps) {
  if (!puck.isEditing) {
    const renderState = resolvePublicTextRenderState({
      content: props.content,
      size: props.size,
      fontSizePx: props.fontSizePx,
      fontSizeRem: props.fontSizeRem,
      align: props.align,
      color: props.color,
      fontFamily: props.fontFamily,
    });

    return (
      <BlockLayout layout={props.layout}>
        <div
          style={{
            fontSize: `${String(renderState.fontSizePx)}px`,
            color: renderState.color,
            fontFamily: renderState.fontFamily,
          }}
          className={cn(
            'cms-inline-text block w-full leading-7 text-slate-700',
            getTextAlignClass(renderState.align)
          )}
          {...(renderState.mode === 'html'
            ? { dangerouslySetInnerHTML: { __html: renderState.html } }
            : { children: renderState.text })}
        />
      </BlockLayout>
    );
  }

  return <InlineTextEditor {...props} />;
}
