import {
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent as ReactMouseEvent,
} from 'react';
import { createPortal } from 'react-dom';
import { Render } from '@puckeditor/core/rsc';
import { Award, Check, Loader2, MapPin, X } from 'lucide-react';
import { ensureFullEditorTemplate, type EditorTemplate } from '@/features/editor/api/template-api';
import { publicPuckConfig } from '@/features/editor/config/public-puck-config';
import { useCreateWebsiteFromTemplate } from '@/features/editor/hooks/useCreateWebsiteFromTemplate';
import { findCanvasAnchorTarget } from '@/features/editor/utils/canvas-link-guard';

export interface TemplatePreviewModalProps {
  template: EditorTemplate | null;
  onClose: () => void;
}

const PREVIEW_DESKTOP_WIDTH = 1366;
const PREVIEW_DESKTOP_HEIGHT = 768;
const PREVIEW_IFRAME_SRCDOC =
  '<!doctype html><html lang="en"><head><meta charset="UTF-8" /><meta name="viewport" content="width=device-width, initial-scale=1.0" /></head><body></body></html>';

function syncDocumentHeadStyles(targetDoc: Document): void {
  targetDoc.head.querySelectorAll('[data-template-preview-style]').forEach((node) => {
    node.remove();
  });

  const headNodes = document.head.querySelectorAll(
    'style, link[rel="stylesheet"], link[rel="preconnect"]'
  );
  headNodes.forEach((node) => {
    const clone = node.cloneNode(true) as HTMLElement;
    clone.setAttribute('data-template-preview-style', 'true');
    targetDoc.head.appendChild(clone);
  });
}

function handlePreviewClickCapture(event: ReactMouseEvent<HTMLDivElement>): void {
  const anchor = findCanvasAnchorTarget(event.target);
  if (!anchor) {
    return;
  }

  event.preventDefault();
  const href = anchor.getAttribute('href')?.trim() ?? '';
  if (href.startsWith('#') && href.length > 1) {
    const sectionId = decodeURIComponent(href.slice(1));
    anchor.ownerDocument
      .getElementById(sectionId)
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } else if (href === '#') {
    anchor.ownerDocument.defaultView?.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function TemplatePreviewDialog({
  template: initialTemplate,
  onClose,
}: {
  template: EditorTemplate;
  onClose: () => void;
}) {
  const titleId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [loadedFullTemplate, setLoadedFullTemplate] = useState<EditorTemplate | null>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const { isCreating, error, createFromTemplate } = useCreateWebsiteFromTemplate();

  useEffect(() => {
    if (!initialTemplate.isCatalogPreview) {
      return;
    }
    let cancelled = false;
    void ensureFullEditorTemplate(initialTemplate).then((full) => {
      if (!cancelled) {
        setLoadedFullTemplate(full);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [initialTemplate]);

  const template =
    loadedFullTemplate?.id === initialTemplate.id ? loadedFullTemplate : initialTemplate;
  const colors = template.themeStyles.vars;
  const paperColor = colors['--color-paper'] ?? '#ffffff';
  const rootThemeStyle = useMemo<CSSProperties>(
    () => ({
      ...colors,
      ...template.puckData.root.props?.themeVars,
      backgroundColor: paperColor,
    }),
    [colors, paperColor, template.puckData.root.props?.themeVars]
  );

  const previewMetadata = useMemo<Record<string, unknown>>(() => ({ isPreview: true }), []);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isCreating) {
        event.preventDefault();
        onClose();
      }
    };

    const iframeDoc = portalContainer?.ownerDocument;
    document.addEventListener('keydown', handleKeyDown);
    iframeDoc?.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      iframeDoc?.removeEventListener('keydown', handleKeyDown);
    };
  }, [isCreating, onClose, portalContainer]);

  useEffect(() => {
    const element = viewportRef.current;
    if (!element) {
      return;
    }

    const updateSize = () => {
      const rect = element.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        setViewportSize({ width: rect.width, height: rect.height });
      }
    };

    updateSize();
    const resizeObserver = new ResizeObserver(updateSize);
    resizeObserver.observe(element);

    return () => {
      resizeObserver.disconnect();
    };
  }, []);

  useEffect(() => {
    const iframeDoc = portalContainer?.ownerDocument;
    if (!iframeDoc) {
      return;
    }

    const headObserver = new MutationObserver((mutations) => {
      const hasStylesheetChange = mutations.some((mutation) =>
        [...mutation.addedNodes, ...mutation.removedNodes].some(
          (node) =>
            node instanceof HTMLElement &&
            (node.tagName === 'STYLE' ||
              (node.tagName === 'LINK' && node.getAttribute('rel') === 'stylesheet'))
        )
      );
      if (hasStylesheetChange) {
        syncDocumentHeadStyles(iframeDoc);
      }
    });
    headObserver.observe(document.head, {
      childList: true,
    });

    return () => {
      headObserver.disconnect();
    };
  }, [portalContainer]);

  const handleIframeLoad = () => {
    const doc = iframeRef.current?.contentDocument;
    if (!doc) {
      return;
    }

    if (!doc.head.querySelector('base')) {
      const base = doc.createElement('base');
      base.href = `${window.location.origin}/`;
      doc.head.prepend(base);
    }

    syncDocumentHeadStyles(doc);
    doc.documentElement.style.scrollBehavior = 'smooth';
    doc.body.style.margin = '0';
    doc.body.style.backgroundColor = paperColor;

    let mountNode = doc.getElementById('template-preview-root');
    if (!mountNode) {
      mountNode = doc.createElement('div');
      mountNode.id = 'template-preview-root';
      doc.body.appendChild(mountNode);
    }
    setPortalContainer(mountNode);
  };

  const scale = viewportSize.width > 0 ? viewportSize.width / PREVIEW_DESKTOP_WIDTH : 0.5;
  const iframeHeight =
    scale > 0 && viewportSize.height > 0
      ? Math.round(viewportSize.height / scale)
      : PREVIEW_DESKTOP_HEIGHT;

  const sectionCount = template.puckData.content.length;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-3 backdrop-blur-[2px] sm:p-5 lg:p-6"
      onClick={() => {
        if (!isCreating) {
          onClose();
        }
      }}
    >
      <div
        className="relative w-full max-w-[1320px]"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <button
          ref={closeButtonRef}
          type="button"
          disabled={isCreating}
          onClick={onClose}
          aria-label="Close template preview"
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-zinc-200 shadow-md transition hover:bg-zinc-700 hover:text-white disabled:cursor-not-allowed disabled:opacity-50 2xl:-right-12 2xl:top-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="grid max-h-[92dvh] w-full grid-cols-1 gap-6 overflow-y-auto rounded-2xl border border-zinc-800 bg-[#18181B] p-5 text-white shadow-2xl sm:p-7 lg:h-[85dvh] lg:max-h-[820px] lg:min-h-[580px] lg:grid-cols-12 lg:gap-7 lg:overflow-hidden"
        >
          <div className="lg:col-span-8 lg:flex lg:min-h-0 lg:flex-col">
            <div
              ref={viewportRef}
              className="relative h-[54dvh] min-h-[340px] w-full overflow-hidden rounded-xl border border-zinc-800 bg-white shadow-lg sm:h-[60dvh] lg:h-full lg:min-h-0 lg:flex-1"
              style={{ backgroundColor: paperColor }}
            >
              <iframe
                ref={iframeRef}
                title={`${template.subtitle} preview`}
                srcDoc={PREVIEW_IFRAME_SRCDOC}
                onLoad={handleIframeLoad}
                className="block border-0"
                style={{
                  width: `${String(PREVIEW_DESKTOP_WIDTH)}px`,
                  height: `${String(iframeHeight)}px`,
                  transform: `scale(${String(scale)})`,
                  transformOrigin: 'top left',
                }}
              />
              {portalContainer &&
                createPortal(
                  <div
                    style={rootThemeStyle}
                    onClickCapture={handlePreviewClickCapture}
                    className="min-h-screen w-full bg-white has-[[data-template-node]]:bg-paper has-[[data-template-node]]:text-ink has-[[data-template-node]]:antialiased"
                  >
                    <Render
                      config={publicPuckConfig}
                      data={template.puckData}
                      metadata={previewMetadata}
                    />
                  </div>,
                  portalContainer
                )}
            </div>
          </div>

          <div className="flex flex-col pt-1 lg:col-span-4 lg:min-h-0 lg:overflow-y-auto lg:pr-1">
            <h2
              id={titleId}
              className="pr-10 font-serif text-xl font-medium leading-snug text-white sm:text-2xl 2xl:pr-0"
            >
              {template.subtitle}
            </h2>

            <div className="mt-4 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-zinc-700 bg-zinc-800 text-xs font-bold text-white"
              >
                C
              </span>
              <span className="min-w-0 truncate text-xs text-zinc-300">
                {template.badge} • {sectionCount} {sectionCount === 1 ? 'section' : 'sections'}
              </span>
            </div>

            <div className="mt-5">
              <button
                type="button"
                disabled={isCreating}
                onClick={() => {
                  void createFromTemplate(template);
                }}
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-white px-5 text-sm font-semibold text-zinc-950 transition-colors hover:bg-zinc-100 disabled:cursor-wait disabled:opacity-70"
              >
                {isCreating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {isCreating ? 'Creating website...' : 'Customise this template'}
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-500/30 bg-red-950/60 px-3.5 py-2.5 text-xs leading-relaxed text-red-200"
              >
                {error}
              </p>
            )}

            <div className="mt-5 border-t border-zinc-800 pt-5">
              <p className="text-xs leading-relaxed text-zinc-300">{template.description}</p>
            </div>

            {template.highlights.length > 0 && (
              <ul className="mt-4 space-y-2 border-t border-zinc-800 pt-4">
                {template.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2 text-xs text-zinc-200">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-zinc-400"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{highlight}</span>
                  </li>
                ))}
              </ul>
            )}

            {(template.location || template.established) && (
              <div className="mt-4 space-y-1.5 border-t border-zinc-800 pt-4 text-xs text-zinc-400">
                {template.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                    <span className="truncate">{template.location}</span>
                  </div>
                )}
                {template.established && (
                  <div className="flex items-center gap-2">
                    <Award className="h-3.5 w-3.5 shrink-0 text-zinc-500" aria-hidden="true" />
                    <span className="truncate">{template.established}</span>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function TemplatePreviewModal({ template, onClose }: TemplatePreviewModalProps) {
  if (!template) {
    return null;
  }

  return <TemplatePreviewDialog key={template.id} template={template} onClose={onClose} />;
}
