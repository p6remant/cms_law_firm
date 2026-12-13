import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Puck, createUsePuck, useGetPuck, type Config as PuckCoreConfig } from '@puckeditor/core';

const usePuckSelector = createUsePuck();
import '@puckeditor/core/puck.css';
import '@/features/editor/styles/inspector.css';
import { AlertTriangle, ArrowLeft, Globe, Loader2, Pencil } from 'lucide-react';
import { useBlocker, useNavigate, useRouter } from '@tanstack/react-router';
import { toast } from 'react-toastify';
import { BlockResizeOverlay } from '@/features/editor/components/BlockResizeOverlay';
import {
  EditorHeaderActionsOverride,
  EditorHeaderActionsProvider,
  type SaveStatus,
  type WebsitePublishStatus,
} from '@/features/editor/components/EditorHeaderActions';
import { MediaActionBar } from '@/features/editor/components/MediaActionBar';
import { MediaDropLayer } from '@/features/editor/components/MediaDropLayer';
import { PublishWebsiteModal } from '@/features/editor/components/PublishWebsiteModal';
import { FloatingContactCanvasChrome } from '@/features/editor/components/blocks/FloatingContactBlock';
import { puckConfig } from '@/features/editor/config/puck-config';
import { editorBlockPlugin } from '@/features/editor/editorBlockPlugin';
import { editorOutlinePlugin, editorDesignPlugin } from '@/features/editor/editorPlugins';
import { editorMediaPlugin } from '@/features/media/editorMediaPlugin';
import type { PuckPageData, Website } from '@/features/editor/types';
import { getWebsite, patchWebsite, publishWebsite } from '@/features/editor/api/website-api';
import { attachCanvasLinkNavigationGuard } from '@/features/editor/utils/canvas-link-guard';
import { launchPreview } from '@/features/editor/utils/preview-launch';
import {
  buildRenamedWebsiteContent,
  getWebsiteTitle,
  normalizeWebsiteContent,
  prepareWebsiteContentForSave,
} from '@/features/editor/utils/website-upsert';
import {
  DEFAULT_PAGE_DATA,
  loadAutoSavePreference,
  saveAutoSavePreference,
  savePageData,
} from '@/features/editor/utils/editor-storage';

function normalizeWebsitePublishStatus(status: string | undefined): WebsitePublishStatus {
  return status?.trim().toUpperCase() === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT';
}

function DraftWebsiteModal({
  isOpen,
  title,
  isUpdating,
  error,
  onCancel,
  onConfirm,
}: {
  isOpen: boolean;
  title: string;
  isUpdating: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isUpdating) {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, isUpdating, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      onClick={() => {
        if (!isUpdating) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="draft-website-modal-title"
        aria-describedby="draft-website-modal-description"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-900">
            <Globe className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="mt-3.5">
            <h2 id="draft-website-modal-title" className="text-base font-semibold text-slate-900">
              Move website to Draft?
            </h2>
            <p
              id="draft-website-modal-description"
              className="mt-1.5 text-xs leading-relaxed text-slate-500"
            >
              Moving &quot;{title || 'Untitled'}&quot; to Draft will unpublish it from your live
              site.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-left text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p>Public visitors will no longer see this website until it is published again.</p>
        </div>

        {error !== null && error.trim().length > 0 && (
          <div
            role="alert"
            className="mt-3 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-left text-xs leading-relaxed text-red-700"
          >
            {error}
          </div>
        )}

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            disabled={isUpdating}
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isUpdating}
            onClick={onConfirm}
            className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isUpdating && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {isUpdating ? 'Updating...' : 'Move to Draft'}
          </button>
        </div>
      </div>
    </div>
  );
}

function UnsavedChangesModal({
  isOpen,
  onCancel,
  onDiscard,
}: {
  isOpen: boolean;
  onCancel: () => void;
  onDiscard: () => void;
}) {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onCancel]);

  if (!isOpen) {
    return null;
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      onClick={onCancel}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="unsaved-changes-modal-title"
        aria-describedby="unsaved-changes-modal-description"
        className="w-full max-w-md rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
        onClick={(event) => {
          event.stopPropagation();
        }}
      >
        <div className="flex flex-col items-center text-center">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-amber-50 text-amber-600">
            <AlertTriangle className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="mt-3.5">
            <h2 id="unsaved-changes-modal-title" className="text-base font-semibold text-slate-900">
              Discard changes?
            </h2>
            <p
              id="unsaved-changes-modal-description"
              className="mt-1.5 text-xs leading-relaxed text-slate-500"
            >
              You have unsaved changes. Are you sure you want to discard them?
            </p>
          </div>
        </div>

        <div className="mt-6 flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onDiscard}
            className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-red-700"
          >
            Discard
          </button>
        </div>
      </div>
    </div>
  );
}

function EditorHeaderTitle({ className }: { className?: string }) {
  const getPuck = useGetPuck();
  const rawTitle = usePuckSelector((state) =>
    typeof state.appState.data.root.props?.title === 'string'
      ? state.appState.data.root.props.title
      : ''
  );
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
      getPuck().dispatch({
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

function EditorCanvasIframe({
  children,
  document,
}: {
  children: React.ReactNode;
  document?: Document;
}) {
  const getPuck = useGetPuck();

  useEffect(() => {
    if (!document) {
      return;
    }

    return attachCanvasLinkNavigationGuard(document, {
      onNewTabAttempt: () => {
        toast.info('Link navigation is disabled in the editor. Use Preview to test links.', {
          toastId: 'editor-canvas-link-guard',
          autoClose: 2500,
        });
      },
    });
  }, [document]);

  // Clicking the empty canvas blurs the previous inline editor and clears the
  // selected block, instead of leaving the last block focused.
  useEffect(() => {
    if (!document) return;

    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Element | null;
      if (!target || typeof target.closest !== 'function') return;
      if (
        target.closest(
          '[data-puck-component], [data-puck-overlay], [data-puck-overlay-portal], [role="toolbar"], [data-media-picker-dialog], [data-resize-handle="true"], [data-column-menu-panel], [data-cms-floating-contact]'
        )
      ) {
        return;
      }

      const active = document.activeElement as HTMLElement | null;
      active?.blur();

      getPuck().dispatch({
        type: 'setUi',
        ui: { itemSelector: null },
        recordHistory: false,
      });
    };

    document.addEventListener('pointerdown', handlePointerDown, true);
    return () => {
      document.removeEventListener('pointerdown', handlePointerDown, true);
    };
  }, [document, getPuck]);

  return (
    <>
      <MediaDropLayer document={document} />
      <FloatingContactCanvasChrome document={document} />
      {children}
    </>
  );
}

function EditorHeader({ children }: { children?: React.ReactNode }) {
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

        const middleSpacer = <div key="editor-header-middle" style={{ gridArea: 'middle' }} />;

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
}

const EDITOR_DND_CONFIG = {
  behavior: 'static' as const,
};

// Hide PuckCanvas loader without waiting for CopyHostStyles → READY. Styles
// still sync via syncHostStyles; waitForStyles only gates the spinner CSS.
const EDITOR_IFRAME_CONFIG = {
  waitForStyles: false,
};

const EDITOR_PLUGINS = [
  editorBlockPlugin,
  editorDesignPlugin,
  editorMediaPlugin,
  editorOutlinePlugin,
];

const EDITOR_OVERRIDES = {
  componentOverlay: BlockResizeOverlay,
  actionBar: MediaActionBar,
  iframe: EditorCanvasIframe,
  header: EditorHeader,
  headerActions: EditorHeaderActionsOverride,
};

export function PuckEditor({ websiteId }: { websiteId: string }) {
  const navigate = useNavigate();
  const router = useRouter();
  const [initialData, setInitialData] = useState<PuckPageData>(DEFAULT_PAGE_DATA);
  const [autoSave, setAutoSave] = useState(() => loadAutoSavePreference(false));
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [websiteRecord, setWebsiteRecord] = useState<Website | null>(null);
  const [websiteStatus, setWebsiteStatus] = useState<WebsitePublishStatus>('DRAFT');
  const [pendingStatusTarget, setPendingStatusTarget] = useState<WebsitePublishStatus | null>(null);
  const [pendingDraftTitle, setPendingDraftTitle] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null);
  const [isLoadingWebsite, setIsLoadingWebsite] = useState(true);
  const [websiteLoadError, setWebsiteLoadError] = useState<string | null>(null);

  const latestDataRef = useRef<PuckPageData>(initialData);
  const saveStatusRef = useRef<SaveStatus>('saved');
  const autoSaveRef = useRef(autoSave);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const websiteStatusRef = useRef<WebsitePublishStatus>('DRAFT');
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const [loadAttempt, setLoadAttempt] = useState(0);
  const hasUnsavedChanges = saveStatus !== 'saved';

  const blocker = useBlocker({
    shouldBlockFn: () => hasUnsavedChanges,
    enableBeforeUnload: () => hasUnsavedChanges,
    withResolver: true,
  });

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
        const normalizedContent = normalizeWebsiteContent(website.content);
        const currentContentTitle =
          typeof normalizedContent.root.props?.title === 'string'
            ? normalizedContent.root.props.title.trim()
            : '';
        const serverName = typeof website.name === 'string' ? website.name.trim() : '';
        const pageData =
          !currentContentTitle && serverName
            ? buildRenamedWebsiteContent(normalizedContent, serverName)
            : normalizedContent;
        const normalizedStatus = normalizeWebsitePublishStatus(website.status);
        websiteStatusRef.current = normalizedStatus;
        latestDataRef.current = pageData;
        setWebsiteRecord(website);
        setWebsiteStatus(normalizedStatus);
        setInitialData(pageData);
        saveStatusRef.current = 'saved';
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
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const handleSave = useCallback((): Promise<boolean> => {
    if (autoSaveTimerRef.current) {
      clearTimeout(autoSaveTimerRef.current);
    }
    saveStatusRef.current = 'saving';
    setSaveStatus('saving');
    const pageData = latestDataRef.current;
    const contentForSave = prepareWebsiteContentForSave(pageData);
    savePageData(contentForSave);

    const savePromise = saveQueueRef.current.then(async () => {
      try {
        const savedWebsite = await patchWebsite(websiteId, {
          name: getWebsiteTitle({ content: contentForSave }, ''),
          content: contentForSave,
          status: websiteStatusRef.current,
        });
        const normalizedStatus = normalizeWebsitePublishStatus(savedWebsite.status);
        websiteStatusRef.current = normalizedStatus;
        setWebsiteRecord(savedWebsite);
        setWebsiteStatus(normalizedStatus);
        const nextSaveStatus: SaveStatus = latestDataRef.current === pageData ? 'saved' : 'unsaved';
        saveStatusRef.current = nextSaveStatus;
        setSaveStatus(nextSaveStatus);
        return true;
      } catch (err: unknown) {
        saveStatusRef.current = 'unsaved';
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
      saveStatusRef.current = 'unsaved';
      setSaveStatus((current) => (current === 'unsaved' ? current : 'unsaved'));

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

  const handleRequestStatusChange = useCallback(
    (nextStatus: WebsitePublishStatus) => {
      if (nextStatus === websiteStatus || isUpdatingStatus) {
        return;
      }
      setStatusUpdateError(null);
      if (nextStatus === 'DRAFT') {
        const currentTitle = latestDataRef.current.root.props?.title;
        setPendingDraftTitle(typeof currentTitle === 'string' ? currentTitle : '');
      }
      setPendingStatusTarget(nextStatus);
    },
    [websiteStatus, isUpdatingStatus]
  );

  const handleCancelStatusChange = useCallback(() => {
    if (!isUpdatingStatus) {
      setStatusUpdateError(null);
      setPendingStatusTarget(null);
    }
  }, [isUpdatingStatus]);

  const handleConfirmPublish = useCallback(async () => {
    if (isUpdatingStatus) {
      return;
    }
    setIsUpdatingStatus(true);
    setStatusUpdateError(null);
    try {
      const saved = await handleSave();
      if (!saved) {
        setStatusUpdateError('Failed to save changes before publishing.');
        return;
      }
      const published = await publishWebsite(websiteId);
      const nextStatus = normalizeWebsitePublishStatus(published.status || 'PUBLISHED');
      websiteStatusRef.current = nextStatus;
      setWebsiteRecord(published);
      setWebsiteStatus(nextStatus);
      setPendingStatusTarget(null);
      toast.success('Website is now published.');
    } catch (err: unknown) {
      setStatusUpdateError(err instanceof Error ? err.message : 'Failed to publish website.');
    } finally {
      setIsUpdatingStatus(false);
    }
  }, [handleSave, isUpdatingStatus, websiteId]);

  const handleConfirmDraft = useCallback(async () => {
    if (isUpdatingStatus) {
      return;
    }
    setIsUpdatingStatus(true);
    setStatusUpdateError(null);
    try {
      const draftContent = prepareWebsiteContentForSave(latestDataRef.current);
      const updated = await patchWebsite(websiteId, {
        name: getWebsiteTitle({ content: draftContent }, ''),
        content: draftContent,
        status: 'DRAFT',
      });
      const nextStatus = normalizeWebsitePublishStatus(updated.status || 'DRAFT');
      websiteStatusRef.current = nextStatus;
      setWebsiteRecord(updated);
      setWebsiteStatus(nextStatus);
      saveStatusRef.current = 'saved';
      setSaveStatus('saved');
      setPendingStatusTarget(null);
      toast.success('Website moved to Draft.');
    } catch (err: unknown) {
      setStatusUpdateError(err instanceof Error ? err.message : 'Failed to move website to Draft.');
    } finally {
      setIsUpdatingStatus(false);
    }
  }, [isUpdatingStatus, websiteId]);

  const handlePreview = useCallback(async () => {
    const previewHref = router.buildLocation({
      to: '/preview/$id',
      params: { id: websiteId },
    }).href;

    await launchPreview({
      previewHref,
      saveStatus: saveStatusRef.current,
      save: handleSave,
    });
  }, [handleSave, router, websiteId]);

  const puckMetadata = useMemo(() => ({ websiteId, isCmsEditor: true }), [websiteId]);

  const handleSaveClick = useCallback(() => {
    void handleSave();
  }, [handleSave]);

  const handlePreviewClick = useCallback(() => {
    void handlePreview();
  }, [handlePreview]);

  const headerActionsContextValue = useMemo(
    () => ({
      autoSave,
      saveStatus,
      websiteStatus,
      isUpdatingStatus,
      onToggleAutoSave: handleAutoSaveToggle,
      onStatusChange: handleRequestStatusChange,
      onSave: handleSaveClick,
      onPreview: handlePreviewClick,
    }),
    [
      autoSave,
      saveStatus,
      websiteStatus,
      isUpdatingStatus,
      handleAutoSaveToggle,
      handleRequestStatusChange,
      handleSaveClick,
      handlePreviewClick,
    ]
  );

  if (isLoadingWebsite) {
    return (
      <div className="flex h-dvh items-center justify-center bg-slate-50 text-sm text-slate-600">
        <Loader2 className="mr-2 h-4 w-4 animate-spin" />
        Loading website...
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
    <div className="cms-editor relative h-dvh w-full">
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
      <EditorHeaderActionsProvider value={headerActionsContextValue}>
        <Puck
          config={puckConfig as PuckCoreConfig}
          data={initialData}
          metadata={puckMetadata}
          plugins={EDITOR_PLUGINS}
          dnd={EDITOR_DND_CONFIG}
          iframe={EDITOR_IFRAME_CONFIG}
          height="100dvh"
          _experimentalFullScreenCanvas
          // Root virtualization keeps off-screen roots unmounted. Floating
          // Contact FABs stay visible via FloatingContactCanvasChrome (iframe
          // body portal), not the in-tree placeholder that virt may unmount.
          _experimentalVirtualization
          onChange={handlePuckChange}
          overrides={EDITOR_OVERRIDES}
        />
      </EditorHeaderActionsProvider>

      <PublishWebsiteModal
        website={pendingStatusTarget === 'PUBLISHED' ? websiteRecord : null}
        isPublishing={isUpdatingStatus}
        error={statusUpdateError}
        onCancel={handleCancelStatusChange}
        onConfirm={() => {
          void handleConfirmPublish();
        }}
      />

      <DraftWebsiteModal
        isOpen={pendingStatusTarget === 'DRAFT'}
        title={pendingDraftTitle}
        isUpdating={isUpdatingStatus}
        error={statusUpdateError}
        onCancel={handleCancelStatusChange}
        onConfirm={() => {
          void handleConfirmDraft();
        }}
      />

      <UnsavedChangesModal
        isOpen={blocker.status === 'blocked'}
        onCancel={() => {
          blocker.reset?.();
        }}
        onDiscard={() => {
          blocker.proceed?.();
        }}
      />
    </div>
  );
}
