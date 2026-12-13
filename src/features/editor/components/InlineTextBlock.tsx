import {
  type ClipboardEvent as ReactClipboardEvent,
  type CSSProperties,
  createElement,
  type KeyboardEvent as ReactKeyboardEvent,
  useCallback,
  useEffect,
  useRef,
  useState,
} from 'react';
import { type PuckContext, useGetPuck } from '@puckeditor/core';
import { createPortal } from 'react-dom';
import { BlockLayout } from '@/features/editor/components/BlockLayout';
import { InlineTextToolbar, type LinkTarget } from '@/features/editor/components/InlineTextToolbar';
import { getTextAlignClass } from '@/features/editor/config/field-options';
import { useBlockClickSelection } from '@/features/editor/hooks/useBlockClickSelection';
import { useFloatingToolbarPosition } from '@/features/editor/hooks/useFloatingToolbarPosition';
import { useSelectBlock } from '@/features/editor/hooks/useSelectedBlockToolbar';
import type { LinkBlockProps, TextAlign, TextProps } from '@/features/editor/types';
import { sanitizeAnchorId } from '@/features/editor/utils/anchor-utils';
import { shouldActivateBlockOnClick } from '@/features/editor/utils/block-click-selection';
import { resolveBlockAlignment } from '@/features/editor/utils/layout-utils';
import {
  clampFontSizePx,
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
  stripInlineAnchorTags,
  type ElementLike,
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
  /** `link` trims the toolbar to inline styles plus the link/anchor controls. */
  toolbarVariant?: 'full' | 'link';
  /** Block-level link destination, used by the Link block. */
  href?: string;
  target?: LinkTarget;
  /** Block-level anchor destination, used by the Link block. */
  anchorId?: string;
};

type InlineTextEditorProps = Omit<InlineTextBlockProps, 'puck'> & {
  /** Enter contentEditable immediately after a deferred dormant block arms on dblclick. */
  startInlineEditing?: boolean;
};

export const INLINE_EDITING_ANCESTOR_ATTR = 'data-cms-inline-editing';

/**
 * Toggles `data-cms-inline-editing="true"` directly on the closest ancestor
 * Puck wrappers (`[data-puck-component]` and `[class*="_DraggableComponent_"]`)
 * so canvas CSS can use O(1) attribute selectors instead of drag-hot `:has()`.
 */
// eslint-disable-next-line react-refresh/only-export-components
export function syncInlineEditingAncestors(
  rootEl: Pick<Element, 'closest'> | null,
  active: boolean
): () => void {
  if (!rootEl) {
    return () => {};
  }

  const puckComponent = rootEl.closest('[data-puck-component]');
  const draggableComponent = rootEl.closest('[class*="_DraggableComponent_"]');
  const targets: Element[] = [];
  if (puckComponent) {
    targets.push(puckComponent);
  }
  if (draggableComponent && draggableComponent !== puckComponent) {
    targets.push(draggableComponent);
  }

  for (const el of targets) {
    if (active) {
      el.setAttribute(INLINE_EDITING_ANCESTOR_ATTR, 'true');
    } else {
      el.removeAttribute(INLINE_EDITING_ANCESTOR_ATTR);
    }
  }

  return () => {
    for (const el of targets) {
      el.removeAttribute(INLINE_EDITING_ANCESTOR_ATTR);
    }
  };
}

const LINK_JUSTIFY_CLASS: Record<TextAlign, string> = {
  left: 'justify-start',
  center: 'justify-center',
  right: 'justify-end',
};

function resolveHref(href: string | undefined): string {
  return normalizeLinkUrl(typeof href === 'string' ? href : '');
}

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

/**
 * Returns the anchor element wrapping the current selection, walking up from the
 * selection node to the editable root.
 */
function findAnchorAtSelection(doc: Document, editableEl: HTMLElement): HTMLAnchorElement | null {
  const selection = doc.getSelection();
  let node: Node | null = selection?.anchorNode ?? null;
  if (!node && selection && selection.rangeCount > 0) {
    node = selection.getRangeAt(0).commonAncestorContainer;
  }

  while (node && node !== editableEl) {
    if (node.nodeType === 1 && (node as Element).tagName.toLowerCase() === 'a') {
      return node as HTMLAnchorElement;
    }
    node = node.parentNode;
  }

  return null;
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

/**
 * Optional readability controls shared by the editor and published render.
 * `maxWidthPx` keeps long lines from stretching across a wide band; the
 * uppercase transform lets an eyebrow read as a label without rewriting the
 * stored copy. A capped line inside a centred block is centred with it.
 */
function resolveReadabilityStyle(
  maxWidthPx?: number,
  textTransform?: 'none' | 'uppercase',
  align?: TextAlign
): CSSProperties {
  const style: CSSProperties = {};
  if (typeof maxWidthPx === 'number' && Number.isFinite(maxWidthPx) && maxWidthPx > 0) {
    style.maxWidth = `${String(Math.round(maxWidthPx))}px`;
    if (align === 'center') {
      style.marginInline = 'auto';
    }
  }
  if (textTransform === 'uppercase') {
    style.textTransform = 'uppercase';
  }
  return style;
}

/**
 * Named type scales used by preset blocks. Each scale owns its responsive size
 * and line height so the generic `leading-7` never wins. A scale applies until
 * the author picks an explicit font size from the inline toolbar.
 */
const SIZE_PRESET_CLASSES: Record<
  | 'section-title'
  | 'card-title'
  | 'card-body'
  | 'feature-row-title'
  | 'feature-row-body'
  | 'eyebrow',
  string
> = {
  'section-title':
    'text-2xl font-semibold leading-8 sm:text-3xl sm:leading-9 lg:text-4xl lg:leading-10',
  'card-title': 'text-base font-semibold leading-6 sm:text-lg sm:leading-7',
  'card-body': 'text-sm leading-relaxed sm:text-base',
  'feature-row-title': 'text-base font-semibold leading-6',
  'feature-row-body': 'text-sm leading-relaxed',
  // Preset eyebrow: a small label that sits above a section heading. Letter
  // case and tracking stay per-preset so both banner styles share the scale.
  eyebrow: 'text-xs font-medium leading-4',
};

/** Bordered pill used by preset badges; the label hugs its copy. */
const CHIP_CLASS =
  'inline-flex w-fit max-w-full items-center border border-neutral-200 bg-neutral-100 px-3 py-1';

/**
 * Returns the preset class list, or `undefined` when a fixed font size wins.
 * `optimisticFontSizePx` is the editor's pending toolbar value; a non-null
 * value means the author just picked a size, so the classes step aside.
 */
function resolveSizePresetClass(
  sizePreset: TextProps['sizePreset'],
  fontSizePx: number | undefined,
  fontSizeRem: string | undefined,
  optimisticFontSizePx?: number | null
): string | undefined {
  if (!sizePreset || sizePreset === 'none') return undefined;
  if (fontSizePx !== undefined || fontSizeRem !== undefined) return undefined;
  if (optimisticFontSizePx !== undefined && optimisticFontSizePx !== null) return undefined;
  return SIZE_PRESET_CLASSES[sizePreset];
}

const TEXT_TAGS = ['div', 'p', 'h1', 'h2', 'h3'] as const;
type TextTag = (typeof TEXT_TAGS)[number];

function resolveTextTag(as: TextProps['as']): TextTag {
  return TEXT_TAGS.find((tag) => tag === as) ?? 'div';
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

function InlineTextStaticView({
  content,
  size,
  align,
  fontSizePx,
  fontSizeRem,
  color,
  fontFamily,
  fontWeight,
  letterSpacingPx,
  lineHeight,
  maxWidthPx,
  textTransform,
  sizePreset,
  chip,
  as,
  layout,
  toolbarVariant = 'full',
  href,
  target = '_self',
  anchorId,
}: Omit<InlineTextBlockProps, 'puck' | 'id'>) {
  const renderState = resolvePublicTextRenderState({
    content,
    size,
    fontSizePx,
    fontSizeRem,
    align,
    color,
    fontFamily,
    fontWeight,
    letterSpacingPx,
    lineHeight,
  });

  const isLinkBlock = toolbarVariant === 'link';
  const resolvedHref = isLinkBlock ? resolveHref(href) : '';
  const resolvedAnchorId = isLinkBlock ? sanitizeAnchorId(anchorId) : '';
  const linkTarget: LinkTarget = target === '_blank' ? '_blank' : '_self';
  const presetClass = resolveSizePresetClass(sizePreset, fontSizePx, fontSizeRem);
  const usesSizePreset = presetClass !== undefined;
  const TextTag = resolveTextTag(as);
  const displayClass = chip
    ? CHIP_CLASS
    : isLinkBlock
      ? 'inline-block w-fit max-w-full'
      : 'block w-full';

  const renderProps =
    renderState.mode === 'html'
      ? {
          dangerouslySetInnerHTML: {
            __html: isLinkBlock ? stripInlineAnchorTags(renderState.html) : renderState.html,
          },
        }
      : { children: renderState.text };

  const style = {
    fontSize: usesSizePreset ? undefined : `${String(renderState.fontSizePx)}px`,
    color: renderState.color,
    fontFamily: renderState.fontFamily,
    fontWeight: renderState.fontWeight,
    letterSpacing:
      renderState.letterSpacingPx !== undefined
        ? `${String(renderState.letterSpacingPx)}px`
        : undefined,
    lineHeight: renderState.lineHeight,
    ...resolveReadabilityStyle(maxWidthPx, textTransform, renderState.align),
  };

  const className = cn(
    'cms-inline-text text-slate-700',
    usesSizePreset ? presetClass : 'leading-7',
    displayClass,
    getTextAlignClass(renderState.align)
  );

  return (
    <BlockLayout layout={layout}>
      {isLinkBlock && resolvedHref ? (
        <a
          href={resolvedHref}
          target={linkTarget}
          rel={linkTarget === '_blank' ? 'noopener noreferrer' : undefined}
          style={style}
          className={className}
          {...renderProps}
        />
      ) : (
        createElement(TextTag, {
          id: resolvedAnchorId || undefined,
          style,
          className,
          ...renderProps,
        })
      )}
    </BlockLayout>
  );
}

/**
 * Dormant Text/Link shell: paints like the published view and only mounts the
 * full inline editor (effects, document listeners, toolbars) after the first
 * click. Avoids store subscriptions so unselected Text does not reintroduce
 * per-block selector fan-out. `event.detail >= 2` arms directly into edit mode
 * when the second click of a double-click still lands on this dormant shell.
 */
function DeferredInlineTextEditor(props: Omit<InlineTextBlockProps, 'puck'>) {
  const [armed, setArmed] = useState(false);
  const [startInlineEditing, setStartInlineEditing] = useState(false);
  const selectBlock = useSelectBlock(props.id);
  const rootRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (armed) return;

    const root = rootRef.current;
    if (!root) return;

    const parent = root.parentElement;
    const hasPuckWrapper = parent?.hasAttribute('data-puck-component') ?? true;
    const surface = parent && !hasPuckWrapper ? parent : root;

    const handleClick = (event: MouseEvent) => {
      if (!shouldActivateBlockOnClick(event.target, { activateOnInteractive: true })) return;
      event.preventDefault();
      event.stopPropagation();
      selectBlock();
      if (event.detail >= 2) {
        setStartInlineEditing(true);
      }
      setArmed(true);
    };

    surface.addEventListener('click', handleClick);
    return () => {
      surface.removeEventListener('click', handleClick);
    };
  }, [armed, selectBlock]);

  if (!armed) {
    return (
      <div ref={rootRef} className="relative">
        <InlineTextStaticView {...props} />
      </div>
    );
  }

  return <InlineTextEditor {...props} startInlineEditing={startInlineEditing} />;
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
  fontWeight,
  letterSpacingPx,
  lineHeight,
  maxWidthPx,
  textTransform,
  sizePreset,
  chip,
  as,
  layout,
  toolbarVariant = 'full',
  href,
  target = '_self',
  anchorId,
  startInlineEditing = false,
}: InlineTextEditorProps) {
  const isLinkBlock = toolbarVariant === 'link';
  const resolvedHref = resolveHref(href);
  const resolvedLinkTarget: LinkTarget = target === '_blank' ? '_blank' : '_self';
  const resolvedAnchorId = sanitizeAnchorId(anchorId);
  const getPuck = useGetPuck();
  const rootRef = useRef<HTMLDivElement>(null);
  const editableRef = useRef<HTMLDivElement>(null);
  const toolbarRef = useRef<HTMLDivElement>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const persistedContentRef = useRef(content);
  const lastRecordedContentRef = useRef(content);
  const isComposingRef = useRef(false);
  const selectBlock = useSelectBlock(id);

  // Keep Text/Link selected on a single click instead of letting Puck's
  // full-screen canvas toggle selection off on a repeat click.
  useBlockClickSelection({
    rootRef,
    onActivate: selectBlock,
    activateOnInteractive: true,
  });

  const [isEditingInline, setIsEditingInline] = useState(startInlineEditing);
  const toolbarPosition = useFloatingToolbarPosition({
    anchorRef: rootRef,
    toolbarRef,
    enabled: isEditingInline,
  });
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
  const [optimisticFontFamily, setOptimisticFontFamily] = useState<string | null>(null);

  const activeFontSizePx =
    optimisticFontSizePx ?? resolveFontSizeNumber(size, fontSizePx, fontSizeRem);
  // A named scale owns the size until the author picks an explicit font size
  // from the inline toolbar; then their value wins over the classes.
  const presetClass = resolveSizePresetClass(
    sizePreset,
    fontSizePx,
    fontSizeRem,
    optimisticFontSizePx
  );
  const usesSizePreset = presetClass !== undefined;
  // A chip hugs its label on one line; a link hugs its text; plain text fills
  // the block so alignment and max-width props keep working.
  const displayClass = chip
    ? CHIP_CLASS
    : isLinkBlock
      ? 'inline-block w-fit max-w-full'
      : 'block w-full';
  const TextTag = resolveTextTag(as);
  const displayedFontSize = draftFontSize ?? String(activeFontSizePx);
  const activeAlign = resolveBlockAlignment(optimisticAlign ?? align);
  const activeColor = optimisticColor ?? color;
  const resolvedFontFamily = resolveFontFamily(fontFamily);
  const activeFontFamily = optimisticFontFamily ?? resolvedFontFamily ?? '';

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

  // The Link block owns its destination as a prop, so its toolbar state must come
  // from props instead of the DOM selection.
  const toolbarFormats: ActiveToolbarFormats = isLinkBlock
    ? {
        ...activeFormats,
        link: resolvedHref.length > 0,
        linkHref: resolvedHref || null,
        linkTarget: resolvedHref ? resolvedLinkTarget : null,
      }
    : activeFormats;

  const commitProps = useCallback(
    (
      partialProps: Partial<TextProps> & Partial<LinkBlockProps> & { richtext?: string },
      recordHistory: boolean
    ) => {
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
    setOptimisticFontFamily(null);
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

  // Mark ancestor Puck wrappers directly so index.css can match O(1) attributes
  // instead of drag-hot :has([data-inline-text-editing='true']) selectors.
  useEffect(() => {
    if (!isEditingInline) return;
    return syncInlineEditingAncestors(rootRef.current, true);
  }, [isEditingInline]);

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

  const handleEditableKeyDown = (e: ReactKeyboardEvent<HTMLDivElement>) => {
    e.stopPropagation();
    if (e.nativeEvent.isComposing || isComposingRef.current) {
      return;
    }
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
      const sanitized = sanitizePastedHtml(html);
      insertHtmlAtSelection(
        editableEl.ownerDocument,
        editableEl,
        isLinkBlock ? stripInlineAnchorTags(sanitized) : sanitized,
        plainText
      );
    }

    saveSelection();
    syncActiveFormats();
    commitCurrentHtml(false);
  };

  const handleApplyLink = (rawUrl: string, nextTarget: LinkTarget = '_self') => {
    const normalized = normalizeLinkUrl(rawUrl);
    if (!normalized) return;

    if (isLinkBlock) {
      // Link blocks store their destination as a prop. Any inline anchor is
      // stripped so the block can never contain a second, hidden destination.
      const editableEl = editableRef.current;
      const cleaned = sanitizeInlineHtml(stripInlineAnchorTags(editableEl?.innerHTML ?? ''));
      if (editableEl && cleaned !== editableEl.innerHTML) {
        editableEl.innerHTML = cleaned;
        lastRecordedContentRef.current = cleaned;
        commitProps(
          {
            href: normalized,
            target: nextTarget,
            anchorId: '',
            [contentPropName]: cleaned,
          },
          true
        );
      } else {
        commitProps({ href: normalized, target: nextTarget, anchorId: '' }, true);
      }
      syncActiveFormats();
      return;
    }

    const editableEl = editableRef.current;
    if (!editableEl) return;

    const doc = editableEl.ownerDocument;
    const range = restoreSelectionOrSelectAll(true);
    const beforeHtml = editableEl.innerHTML;
    const executed = runRichTextCommand(doc, 'createLink', normalized);

    if ((!executed || editableEl.innerHTML === beforeHtml) && range && !range.collapsed) {
      wrapRangeWithTag(
        range,
        'a',
        nextTarget === '_blank'
          ? { href: normalized, target: '_blank', rel: 'noopener noreferrer' }
          : { href: normalized }
      );
    }

    // execCommand('createLink') never carries the target, so stamp it onto the
    // anchor at the current selection.
    const anchor = findAnchorAtSelection(doc, editableEl);
    if (anchor) {
      if (nextTarget === '_blank') {
        anchor.setAttribute('target', '_blank');
        anchor.setAttribute('rel', 'noopener noreferrer');
      } else {
        anchor.removeAttribute('target');
        anchor.removeAttribute('rel');
      }
    }

    saveSelection();
    syncActiveFormats();
    commitCurrentHtml(true);
  };

  const handleApplyAnchor = (rawAnchorId: string) => {
    const nextAnchorId = sanitizeAnchorId(rawAnchorId);
    if (!nextAnchorId) return;

    // Anchors and links are mutually exclusive for this block.
    commitProps({ anchorId: nextAnchorId, href: '', target: '_self' }, true);
    syncActiveFormats();
  };

  const handleUnlink = () => {
    if (isLinkBlock) {
      commitProps(resolvedHref ? { href: '' } : { anchorId: '' }, true);
      syncActiveFormats();
      return;
    }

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

  const handleFontFamilyChange = (nextFontFamily: string) => {
    const trimmed = nextFontFamily.trim();
    setOptimisticFontFamily(trimmed);
    commitProps({ fontFamily: trimmed }, true);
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
        id={resolvedAnchorId || undefined}
        data-inline-text-editing={isEditingInline ? 'true' : undefined}
        className={cn(
          'relative',
          isLinkBlock ? 'flex w-fit max-w-full' : 'block w-full',
          isLinkBlock && LINK_JUSTIFY_CLASS[activeAlign]
        )}
      >
        {isEditingInline &&
          portalTarget &&
          createPortal(
            <InlineTextToolbar
              toolbarRef={toolbarRef}
              position={toolbarPosition}
              variant={toolbarVariant}
              anchorId={resolvedAnchorId}
              activeFormats={toolbarFormats}
              activeAlign={activeAlign}
              activeColor={activeColor ?? ''}
              activeFontSizePx={activeFontSizePx}
              activeFontFamily={activeFontFamily}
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
              onFontFamilyChange={handleFontFamilyChange}
              onApplyLink={handleApplyLink}
              onApplyAnchor={handleApplyAnchor}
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
            data-placeholder={isLinkBlock ? 'Link' : undefined}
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
            onCompositionStart={() => {
              isComposingRef.current = true;
            }}
            onCompositionEnd={() => {
              isComposingRef.current = false;
              commitCurrentHtml(false);
              syncActiveFormats();
            }}
            onInput={() => {
              if (isComposingRef.current) return;
              commitCurrentHtml(false);
              syncActiveFormats();
            }}
            style={{
              fontSize: usesSizePreset ? undefined : `${String(activeFontSizePx)}px`,
              color: activeColor || undefined,
              fontFamily: activeFontFamily || undefined,
              fontWeight: fontWeight,
              letterSpacing:
                letterSpacingPx !== undefined ? `${String(letterSpacingPx)}px` : undefined,
              lineHeight: lineHeight,
              ...resolveReadabilityStyle(maxWidthPx, textTransform, activeAlign),
            }}
            className={cn(
              'cms-inline-text rounded-xs text-slate-700 ring-1 ring-sky-500 outline-none',
              usesSizePreset ? presetClass : 'leading-7',
              chip ? CHIP_CLASS : cn('px-1', displayClass),
              isLinkBlock && 'cms-link-editable',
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
              fontFamily: activeFontFamily || undefined,
              fontWeight: fontWeight,
              letterSpacingPx: letterSpacingPx,
              lineHeight: lineHeight,
            });

            const previewContentProps =
              previewRenderState.mode === 'html'
                ? {
                    dangerouslySetInnerHTML: {
                      __html: isLinkBlock
                        ? stripInlineAnchorTags(previewRenderState.html)
                        : previewRenderState.html,
                    },
                  }
                : { children: previewRenderState.text };

            const previewClassName = cn(
              'cms-inline-text text-slate-700',
              usesSizePreset ? presetClass : 'leading-7',
              displayClass,
              getTextAlignClass(previewRenderState.align)
            );

            const previewStyle = {
              fontSize: usesSizePreset ? undefined : `${String(previewRenderState.fontSizePx)}px`,
              color: previewRenderState.color,
              fontFamily: previewRenderState.fontFamily,
              fontWeight: previewRenderState.fontWeight,
              letterSpacing:
                previewRenderState.letterSpacingPx !== undefined
                  ? `${String(previewRenderState.letterSpacingPx)}px`
                  : undefined,
              lineHeight: previewRenderState.lineHeight,
              ...resolveReadabilityStyle(maxWidthPx, textTransform, previewRenderState.align),
            };

            const placeholder = isLinkBlock ? 'Link' : undefined;

            if (isLinkBlock && resolvedHref) {
              return (
                <a
                  href={resolvedHref}
                  target={resolvedLinkTarget}
                  rel={resolvedLinkTarget === '_blank' ? 'noopener noreferrer' : undefined}
                  style={previewStyle}
                  data-placeholder={placeholder}
                  className={cn('cms-link-editable', previewClassName)}
                  {...previewContentProps}
                />
              );
            }

            return createElement(TextTag, {
              style: previewStyle,
              'data-placeholder': placeholder,
              className: cn(isLinkBlock && 'cms-link-editable', previewClassName),
              ...previewContentProps,
            });
          })()
        )}
      </div>
    </BlockLayout>
  );
}

/**
 * Renders Text blocks cleanly on the public site and enables double-click rich inline
 * formatting + resize properties in the Puck editor (never activating on hover).
 *
 * In the editor, Text stays dormant (static paint only) until the first click or
 * double-click so large templates do not mount hundreds of document listeners
 * and toolbar effects up front.
 */
export function InlineTextBlock({ puck, ...props }: InlineTextBlockProps) {
  if (!puck.isEditing) {
    return <InlineTextStaticView {...props} />;
  }

  return <DeferredInlineTextEditor {...props} />;
}
