import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Puck, usePuck, type Config as PuckCoreConfig } from '@puckeditor/core';
import '@puckeditor/core/puck.css';
import { ArrowLeft, Check, Loader2, Pencil, Save } from 'lucide-react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'react-toastify';
import { BlockResizeOverlay } from '@/features/editor/components/BlockResizeOverlay';
import { puckConfig } from '@/features/editor/config/puck-config';
import type { PuckPageData } from '@/features/editor/types';
import { getWebsite, patchWebsite } from '@/features/editor/api/website-api';
import { normalizeWebsiteContent } from '@/features/editor/utils/website-upsert';
import {
  DEFAULT_PAGE_DATA,
  loadAutoSavePreference,
  saveAutoSavePreference,
  savePageData,
} from '@/features/editor/utils/editor-storage';

type SaveStatus = 'saved' | 'unsaved' | 'saving';

function PuckIframeGuard({
  children,
  iframeDocument,
  onReady,
}: {
  children: React.ReactNode;
  iframeDocument?: Document;
  onReady: () => void;
}) {
  useEffect(() => {
    if (!iframeDocument) {
      return;
    }

    const handleClick = (event: MouseEvent) => {
      const target = event.target;
      if (target instanceof Element && target.closest('a')) {
        event.preventDefault();
      }
    };

    iframeDocument.addEventListener('click', handleClick);
    const frameId = window.requestAnimationFrame(() => {
      onReady();
    });

    return () => {
      iframeDocument.removeEventListener('click', handleClick);
      window.cancelAnimationFrame(frameId);
    };
  }, [iframeDocument, onReady]);

  return <>{children}</>;
}

function EditorHeaderTitle({ className }: { className?: string }) {
  const { appState, dispatch } = usePuck();
  const rawTitle =
    typeof appState.data.root.props?.title === 'string' ? appState.data.root.props.title : '';
  const hasTitle = rawTitle.trim().length > 0;
  const currentTitle = hasTitle ? rawTitle : '';
  const displayTitle = hasTitle ? rawTitle : 'Untitled';

  const [isEditing, setIsEditing] = useState(false);
  const [draftTitle, setDraftTitle] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  const handleStartEdit = () => {
    setDraftTitle(currentTitle);
    setIsEditing(true);
    setTimeout(() => {
      inputRef.current?.focus();
      inputRef.current?.select();
    }, 0);
  };

  const commitTitle = () => {
    const trimmed = draftTitle.trim();
    setIsEditing(false);

    if (trimmed !== currentTitle) {
      dispatch({
        type: 'setData',
        data: (prevData) => ({
          ...prevData,
          root: {
            ...prevData.root,
            props: {
              ...prevData.root.props,
              title: trimmed,
            },
          },
        }),
      });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      commitTitle();
    } else if (e.key === 'Escape') {
      setIsEditing(false);
    }
  };

  const charLength = (isEditing ? draftTitle : displayTitle).length;
  const inputWidthCh = Math.min(Math.max(charLength + 2, 16), 40);

  return (
    <div className={`relative flex items-center min-w-0 ${className ?? ''}`}>
      {isEditing ? (
        <input
          ref={inputRef}
          type="text"
          value={draftTitle}
          onChange={(e) => {
            setDraftTitle(e.target.value);
          }}
          onBlur={commitTitle}
          onKeyDown={handleKeyDown}
          autoFocus
          style={{
            color: '#0f172a',
            width: `${String(inputWidthCh)}ch`,
            fieldSizing: 'content',
          }}
          className="h-7 min-w-[140px] max-w-[260px] rounded border-0 bg-transparent px-1 py-0.5 text-xs font-semibold !text-neutral-900 shadow-none outline-none ring-0 transition-colors placeholder:text-neutral-400 focus:border-0 focus:bg-transparent focus:outline-none focus:ring-0 sm:max-w-[400px] sm:text-sm"
          placeholder="Untitled"
          aria-label="Document Title"
        />
      ) : (
        <button
          type="button"
          onClick={handleStartEdit}
          style={{
            color: hasTitle ? '#0f172a' : '#94a3b8',
          }}
          className="group flex h-7 max-w-[260px] cursor-text items-center gap-1.5 rounded bg-transparent px-1 py-0.5 text-left text-xs transition-colors hover:opacity-80 focus:bg-transparent focus:outline-none focus:ring-0 sm:max-w-[400px] sm:text-sm"
          title="Click to rename document"
        >
          <span
            className={`truncate ${
              hasTitle ? 'font-semibold !text-neutral-900' : 'font-normal italic !text-neutral-400'
            }`}
          >
            {displayTitle}
          </span>
          <Pencil className="h-3 w-3 shrink-0 text-neutral-400 opacity-0 transition-opacity group-hover:opacity-100" />
        </button>
      )}
    </div>
  );
}

function EditorHeaderActions({
  autoSave,
  saveStatus,
  onToggleAutoSave,
  onSave,
  onPreview,
}: {
  autoSave: boolean;
  saveStatus: SaveStatus;
  onToggleAutoSave: (enabled: boolean) => void;
  onSave: () => void;
  onPreview: () => void;
}) {
  return (
    <div className="flex items-center gap-2">
      {/* Save status badge */}
      <div className="hidden min-w-[60px] items-center gap-1 text-[11px] text-neutral-500 sm:flex">
        {saveStatus === 'saving' && (
          <>
            <Loader2 className="h-3 w-3 animate-spin text-neutral-600" />
            <span>Saving...</span>
          </>
        )}
        {saveStatus === 'saved' && (
          <>
            <Check className="h-3 w-3 text-emerald-600" />
            <span className="font-medium text-emerald-700">Saved</span>
          </>
        )}
        {saveStatus === 'unsaved' && (
          <>
            <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
            <span className="text-amber-700">Unsaved</span>
          </>
        )}
      </div>

      {/* Auto-save toggle switch */}
      <button
        type="button"
        role="switch"
        aria-checked={autoSave}
        onClick={() => {
          onToggleAutoSave(!autoSave);
        }}
        className="flex h-6 items-center gap-1.5 rounded border border-neutral-200 bg-white px-2 text-[11px] font-medium text-neutral-600 transition hover:bg-neutral-50 focus:outline-none focus:ring-1 focus:ring-neutral-400"
        title={autoSave ? 'Auto-save is enabled' : 'Auto-save is disabled'}
      >
        <span>Auto-save</span>
        <span
          className={`relative inline-flex h-3 w-5 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
            autoSave ? 'bg-emerald-600' : 'bg-neutral-300'
          }`}
        >
          <span
            className={`mt-[1px] pointer-events-none inline-block h-2.5 w-2.5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
              autoSave ? 'translate-x-2' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>

      {/* Action buttons (Preview & Save) styled compact */}
      <div className="flex items-center gap-1.5">
        <button
          type="button"
          onClick={onPreview}
          className="flex h-6 items-center rounded border border-neutral-300 bg-white px-2 text-[11px] font-medium text-neutral-700 shadow-2xs transition hover:bg-neutral-50 active:bg-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400"
        >
          Preview
        </button>
        <button
          type="button"
          onClick={onSave}
          disabled={saveStatus === 'saving'}
          className="flex h-6 items-center gap-1 rounded bg-blue-600 px-2 text-[11px] font-medium text-white shadow-2xs transition hover:bg-blue-700 active:bg-blue-800 disabled:cursor-not-allowed disabled:opacity-50 focus:outline-none focus:ring-1 focus:ring-blue-500"
        >
          <Save className="h-3 w-3" />
          <span>Save</span>
        </button>
      </div>
    </div>
  );
}

export function PuckEditor({ websiteId }: { websiteId: string }) {
  const navigate = useNavigate();
  const [initialData, setInitialData] = useState<PuckPageData>(DEFAULT_PAGE_DATA);
  const [autoSave, setAutoSave] = useState(() => loadAutoSavePreference());
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [isLoadingWebsite, setIsLoadingWebsite] = useState(true);
  const [isCanvasReady, setIsCanvasReady] = useState(false);
  const [websiteLoadError, setWebsiteLoadError] = useState<string | null>(null);

  const latestDataRef = useRef<PuckPageData>(initialData);
  const autoSaveRef = useRef(autoSave);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const websiteStatusRef = useRef('DRAFT');
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    autoSaveRef.current = autoSave;
  }, [autoSave]);

  useEffect(() => {
    const id = websiteId.trim();
    if (!id) {
      return;
    }

    let isCancelled = false;

    void getWebsite(id)
      .then((website) => {
        if (isCancelled) {
          return;
        }
        const pageData = normalizeWebsiteContent(website.content);
        websiteStatusRef.current = (website.status || 'DRAFT').toUpperCase();
        latestDataRef.current = pageData;
        setInitialData(pageData);
        setIsCanvasReady(false);
        setSaveStatus('saved');
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          setWebsiteLoadError(err instanceof Error ? err.message : 'Failed to load website');
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoadingWebsite(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [websiteId, loadAttempt]);

  useEffect(() => {
    if (isLoadingWebsite || isCanvasReady) {
      return;
    }
    const fallbackTimer = setTimeout(() => {
      setIsCanvasReady(true);
    }, 2500);
    return () => {
      clearTimeout(fallbackTimer);
    };
  }, [isLoadingWebsite, isCanvasReady]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const handleCanvasReady = useCallback(() => {
    setIsCanvasReady(true);
  }, []);

  const handleSave = useCallback((): Promise<boolean> => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    setSaveStatus('saving');
    const pageData = latestDataRef.current;
    savePageData(pageData);

    const savePromise = saveQueueRef.current.then(async () => {
      try {
        const savedWebsite = await patchWebsite(websiteId, {
          content: pageData,
          status: (websiteStatusRef.current || 'DRAFT').toUpperCase(),
        });
        websiteStatusRef.current = (savedWebsite.status || 'DRAFT').toUpperCase();
        setSaveStatus(latestDataRef.current === pageData ? 'saved' : 'unsaved');
        return true;
      } catch (err: unknown) {
        setSaveStatus('unsaved');
        toast.error(err instanceof Error ? err.message : 'Failed to save website');
        return false;
      }
    });
    saveQueueRef.current = savePromise;
    return savePromise;
  }, [websiteId]);

  const handleAutoSaveToggle = useCallback(
    (enabled: boolean) => {
      setAutoSave(enabled);
      autoSaveRef.current = enabled;
      saveAutoSavePreference(enabled);
      if (enabled) {
        void handleSave();
      }
    },
    [handleSave]
  );

  const handlePuckChange = useCallback(
    (data: unknown) => {
      latestDataRef.current = data as PuckPageData;
      setSaveStatus('unsaved');

      if (autoSaveRef.current) {
        if (autoSaveTimerRef.current) {
          clearTimeout(autoSaveTimerRef.current);
        }
        autoSaveTimerRef.current = setTimeout(() => {
          void handleSave();
        }, 1000);
      }
    },
    [handleSave]
  );

  const handlePreview = useCallback(async () => {
    if (await handleSave()) {
      await navigate({
        to: '/preview/$id',
        params: { id: websiteId },
      });
    }
  }, [handleSave, navigate, websiteId]);

  if (isLoadingWebsite) {
    return (
      <div
        role="status"
        aria-live="polite"
        className="flex h-dvh flex-col items-center justify-center gap-3 bg-slate-50 px-6 text-center"
      >
        <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white shadow-xs">
          <Loader2 className="h-6 w-6 animate-spin text-slate-900" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-slate-900">Loading template in editor...</p>
          <p className="text-xs text-slate-500">
            Fetching template layout and preparing editable blocks
          </p>
        </div>
      </div>
    );
  }

  if (websiteLoadError) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-slate-50 px-6 text-center">
        <p className="text-sm text-red-700">{websiteLoadError}</p>
        <button
          type="button"
          onClick={() => {
            setWebsiteLoadError(null);
            setIsLoadingWebsite(true);
            setIsCanvasReady(false);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="relative h-dvh w-full">
      {!isCanvasReady && (
        <div
          role="status"
          aria-live="polite"
          className="fixed inset-0 z-100 flex flex-col items-center justify-center gap-3 bg-slate-50/95 px-6 text-center backdrop-blur-xs"
        >
          <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white shadow-xs">
            <Loader2 className="h-6 w-6 animate-spin text-slate-900" />
          </div>
          <div className="space-y-1">
            <p className="text-sm font-semibold text-slate-900">Preparing Puck Editor...</p>
            <p className="text-xs text-slate-500">Rendering template sections and styles</p>
          </div>
        </div>
      )}
      <button
        type="button"
        aria-label="Back to workspace"
        title="Back to workspace"
        onClick={() => {
          void navigate({ to: '/dashboard' });
        }}
        className="absolute left-3 top-1.5 z-50 flex h-7 w-7 items-center justify-center rounded text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
      >
        <ArrowLeft className="h-4 w-4" />
      </button>
      <Puck
        config={puckConfig as PuckCoreConfig}
        data={initialData}
        height="100dvh"
        _experimentalFullScreenCanvas
        onChange={handlePuckChange}
        overrides={{
          componentOverlay: BlockResizeOverlay,
          iframe: ({ children, document: iframeDocument }) => (
            <PuckIframeGuard iframeDocument={iframeDocument} onReady={handleCanvasReady}>
              {children}
            </PuckIframeGuard>
          ),
          header: ({ children }) => {
            if (React.isValidElement(children)) {
              const inner = (children.props as { children?: React.ReactNode }).children;
              if (
                React.isValidElement<{
                  children?: React.ReactNode[];
                  style?: React.CSSProperties;
                }>(inner)
              ) {
                const innerProps = inner.props;
                if (Array.isArray(innerProps.children)) {
                  const [toggle, , tools] = innerProps.children;

                  const leftSection = (
                    <div
                      key="editor-header-left"
                      className="flex min-w-0 items-center gap-2"
                      style={{ gridArea: 'left' }}
                    >
                      <div className="flex items-center gap-1 [&_button]:!h-7 [&_button]:!min-h-7 [&_button]:!w-7 [&_button]:!min-w-7 [&_button]:!p-1 [&_svg]:!h-3.5 [&_svg]:!w-3.5">
                        {toggle}
                      </div>
                      <span
                        className="hidden h-3.5 w-px shrink-0 bg-neutral-200 sm:inline-block"
                        aria-hidden="true"
                      />
                      <EditorHeaderTitle key="editor-title" />
                    </div>
                  );

                  const middleSpacer = (
                    <div key="editor-header-middle" style={{ gridArea: 'middle' }} />
                  );

                  const styledTools = React.isValidElement<{ className?: string }>(tools)
                    ? React.cloneElement(tools, {
                        className: `${tools.props.className ?? ''} [&_[class*="history"]]:!flex [&_[class*="history"]]:!items-center [&_[class*="history"]_button]:!h-6 [&_[class*="history"]_button]:!w-6 [&_[class*="history"]_button]:!min-h-6 [&_[class*="history"]_button]:!min-w-6 [&_[class*="history"]_button]:!p-0.5 [&_[class*="history"]_button]:!rounded [&_[class*="history"]_svg]:!h-3.5 [&_[class*="history"]_svg]:!w-3.5 [&_[class*="IconButton"]]:!h-6 [&_[class*="IconButton"]]:!w-6 [&_[class*="IconButton"]]:!min-h-6 [&_[class*="IconButton"]]:!min-w-6 [&_[class*="IconButton"]]:!p-0.5 [&_[class*="IconButton"]_svg]:!h-3.5 [&_[class*="IconButton"]_svg]:!w-3.5`,
                      })
                    : tools;

                  const newInner = React.cloneElement(
                    inner,
                    {
                      style: {
                        ...innerProps.style,
                        paddingTop: '6px',
                        paddingBottom: '6px',
                        alignItems: 'center',
                        gridTemplateColumns: 'auto 1fr auto',
                      },
                    },
                    leftSection,
                    middleSpacer,
                    styledTools
                  );
                  return React.cloneElement(children, {}, newInner);
                }
              }
              return children;
            }
            return <>{children}</>;
          },
          headerActions: () => (
            <EditorHeaderActions
              autoSave={autoSave}
              saveStatus={saveStatus}
              onToggleAutoSave={handleAutoSaveToggle}
              onSave={() => {
                void handleSave();
              }}
              onPreview={() => {
                void handlePreview();
              }}
            />
          ),
        }}
      />
    </div>
  );
}
