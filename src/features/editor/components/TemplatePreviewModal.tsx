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
import { Render, type Config as PuckCoreConfig } from '@puckeditor/core';
import { Award, Check, Loader2, MapPin, X } from 'lucide-react';
import { getEditorTemplate, type EditorTemplate } from '@/features/editor/api/template-api';
import { puckConfig } from '@/features/editor/config/puck-config';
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
  template,
  onClose,
}: {
  template: EditorTemplate;
  onClose: () => void;
}) {
  const titleId = useId();
  const viewportRef = useRef<HTMLDivElement>(null);
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [portalContainer, setPortalContainer] = useState<HTMLElement | null>(null);
  const [viewportSize, setViewportSize] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });
  const { isCreating, error, createFromTemplate } = useCreateWebsiteFromTemplate();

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

    const headObserver = new MutationObserver(() => {
      syncDocumentHeadStyles(iframeDoc);
    });
    headObserver.observe(document.head, {
      childList: true,
      subtree: true,
      characterData: true,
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
          className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-full border border-slate-300 bg-white text-slate-600 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50 2xl:-right-12 2xl:top-0"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>

        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby={titleId}
          className="grid max-h-[92dvh] w-full grid-cols-1 gap-6 overflow-y-auto rounded-2xl border border-slate-200 bg-white p-5 text-slate-900 sm:p-7 lg:h-[85dvh] lg:max-h-[820px] lg:min-h-[580px] lg:grid-cols-12 lg:gap-7 lg:overflow-hidden"
        >
          <div className="lg:col-span-8 lg:flex lg:min-h-0 lg:flex-col">
            <div
              ref={viewportRef}
              className="relative h-[54dvh] min-h-[340px] w-full overflow-hidden rounded-xl border border-slate-300 bg-white sm:h-[60dvh] lg:h-full lg:min-h-0 lg:flex-1"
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
                      config={puckConfig as PuckCoreConfig}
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
              className="pr-10 font-serif text-xl font-medium leading-snug text-slate-900 sm:text-2xl 2xl:pr-0"
            >
              {template.subtitle}
            </h2>

            <div className="mt-4 flex items-center gap-2.5">
              <span
                aria-hidden="true"
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-slate-300 bg-slate-200 text-xs font-bold text-slate-700"
              >
                C
              </span>
              <span className="min-w-0 truncate text-xs text-slate-500">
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
                className="inline-flex h-10 w-full cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-sm font-semibold text-white transition-colors hover:bg-slate-800 disabled:cursor-wait disabled:opacity-70"
              >
                {isCreating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
                {isCreating ? 'Creating website...' : 'Customise this template'}
              </button>
            </div>

            {error && (
              <p
                role="alert"
                className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs leading-relaxed text-red-700"
              >
                {error}
              </p>
            )}

            <div className="mt-5 border-t border-slate-200 pt-5">
              <p className="text-xs leading-relaxed text-slate-600">{template.description}</p>
            </div>

            {template.highlights.length > 0 && (
              <ul className="mt-4 space-y-2 border-t border-slate-200 pt-4">
                {template.highlights.map((highlight) => (
                  <li key={highlight} className="flex items-start gap-2 text-xs text-slate-700">
                    <Check
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 text-slate-400"
                      aria-hidden="true"
                    />
                    <span className="leading-relaxed">{highlight}</span>
                  </li>
                ))}
              </ul>
            )}

            {(template.location || template.established) && (
              <div className="mt-4 space-y-1.5 border-t border-slate-200 pt-4 text-xs text-slate-500">
                {template.location && (
                  <div className="flex items-center gap-2">
                    <MapPin className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                    <span className="truncate">{template.location}</span>
                  </div>
                )}
                {template.established && (
                  <div className="flex items-center gap-2">
                    <Award className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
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

function TemplatePreviewLoader({
  templateId,
  fallback,
  onClose,
}: {
  templateId: string;
  fallback: EditorTemplate;
  onClose: () => void;
}) {
  const [fullTemplate, setFullTemplate] = useState<EditorTemplate | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Parent remounts this loader with key={template.id}, so local state starts
  // clean; only subscribe to the async full-template fetch here.
  useEffect(() => {
    let cancelled = false;
    void getEditorTemplate(templateId)
      .then((loaded) => {
        if (!cancelled) {
          setFullTemplate(loaded);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          setLoadError(err instanceof Error ? err.message : 'Failed to load template preview.');
        }
      });
    return () => {
      cancelled = true;
    };
  }, [templateId]);

  if (loadError) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-6">
        <div className="max-w-md rounded-xl border border-red-200 bg-white p-6 text-sm text-red-700">
          <p>{loadError}</p>
          <button
            type="button"
            onClick={onClose}
            className="mt-4 rounded-md bg-slate-900 px-4 py-2 text-white"
          >
            Close
          </button>
        </div>
      </div>
    );
  }

  if (!fullTemplate) {
    return (
      <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/65 p-6 text-sm text-white">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" aria-hidden="true" />
        Loading full template preview…
        <span className="sr-only">{fallback.name}</span>
      </div>
    );
  }

  return <TemplatePreviewDialog key={fullTemplate.id} template={fullTemplate} onClose={onClose} />;
}

export function TemplatePreviewModal({ template, onClose }: TemplatePreviewModalProps) {
  if (!template) {
    return null;
  }

  return (
    <TemplatePreviewLoader
      key={template.id}
      templateId={template.id}
      fallback={template}
      onClose={onClose}
    />
  );
}
