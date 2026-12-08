import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  Puck,
  createUsePuck,
  useGetPuck,
  type Config as PuckCoreConfig,
  type IframeConfig,
  type Overrides,
  type PuckAction,
  type PuckApi,
} from '@puckeditor/core';
import '@puckeditor/core/no-external.css';
import { AlertTriangle, ArrowLeft, Check, Globe, Loader2, Pencil, Save } from 'lucide-react';
import { useBlocker, useNavigate, useRouter } from '@tanstack/react-router';
import { toast } from 'react-toastify';
import { BlockResizeOverlay } from '@/features/editor/components/BlockResizeOverlay';
import { PublishWebsiteModal } from '@/features/editor/components/PublishWebsiteModal';
import { puckConfig } from '@/features/editor/config/puck-config';
import type { PuckPageData, Website } from '@/features/editor/types';
import {
  getWebsite,
  patchWebsite,
  peekPrimedWebsite,
  publishWebsite,
} from '@/features/editor/api/website-api';
import { attachCanvasLinkNavigationGuard } from '@/features/editor/utils/canvas-link-guard';
import { resolveInsertedTemplateNodeDefaults } from '@/features/editor/utils/template-insert-defaults';
import { normalizeWebsiteContent } from '@/features/editor/utils/website-upsert';
import {
  DEFAULT_PAGE_DATA,
  loadAutoSavePreference,
  saveAutoSavePreference,
  savePageData,
} from '@/features/editor/utils/editor-storage';

const useSelectorPuck = createUsePuck();

const PUCK_IFRAME_CONFIG: IframeConfig = {
  enabled: true,
  waitForStyles: false,
};

type SaveStatus = 'saved' | 'unsaved' | 'saving';
type WebsitePublishStatus = 'DRAFT' | 'PUBLISHED';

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

type EditorHeaderContextValue = {
  autoSave: boolean;
  saveStatus: SaveStatus;
  websiteStatus: WebsitePublishStatus;
  isUpdatingStatus: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onStatusChange: (nextStatus: WebsitePublishStatus) => void;
  onSave: () => void;
  onPreview: () => void;
  registerGetPuck: (getter: () => PuckApi) => void;
};

const EditorHeaderContext = createContext<EditorHeaderContextValue | null>(null);

function EditorHeaderTitle({ className }: { className?: string }) {
  const rawTitle = useSelectorPuck((s) =>
    typeof s.appState.data.root.props?.title === 'string' ? s.appState.data.root.props.title : ''
  );
  const getPuck = useGetPuck();
  const headerCtx = useContext(EditorHeaderContext);
  const hasTitle = rawTitle.trim().length > 0;
  const currentTitle = hasTitle ? rawTitle : '';
  const displayTitle = hasTitle ? rawTitle : 'Untitled';

  useEffect(() => {
    headerCtx?.registerGetPuck(getPuck);
  }, [getPuck, headerCtx]);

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

function EditorHeaderActions({
  autoSave,
  saveStatus,
  websiteStatus,
  isUpdatingStatus,
  onToggleAutoSave,
  onStatusChange,
  onSave,
  onPreview,
}: {
  autoSave: boolean;
  saveStatus: SaveStatus;
  websiteStatus: WebsitePublishStatus;
  isUpdatingStatus: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onStatusChange: (nextStatus: WebsitePublishStatus) => void;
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

      {/* Status selector (Draft / Published) */}
      <select
        aria-label="Website status"
        value={websiteStatus}
        disabled={isUpdatingStatus}
        onChange={(e) => {
          onStatusChange(e.target.value === 'PUBLISHED' ? 'PUBLISHED' : 'DRAFT');
        }}
        className={`h-6 cursor-pointer rounded border px-2 text-[11px] font-medium shadow-2xs transition focus:outline-none focus:ring-1 focus:ring-neutral-400 disabled:cursor-not-allowed disabled:opacity-50 ${
          websiteStatus === 'PUBLISHED'
            ? 'border-emerald-200 bg-emerald-50 text-emerald-700 hover:bg-emerald-100/70'
            : 'border-neutral-200 bg-white text-neutral-700 hover:bg-neutral-50'
        }`}
        title="Change website publish status"
      >
        <option value="DRAFT">Draft</option>
        <option value="PUBLISHED">Published</option>
      </select>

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

function EditorCanvasIframe({
  children,
  document,
}: {
  children: React.ReactNode;
  document?: Document;
}) {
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

  return <>{children}</>;
}

function EditorHeaderOverride({ children }: { children: React.ReactNode }) {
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

function EditorHeaderActionsOverride() {
  const ctx = useContext(EditorHeaderContext);
  if (!ctx) {
    return <></>;
  }

  return (
    <EditorHeaderActions
      autoSave={ctx.autoSave}
      saveStatus={ctx.saveStatus}
      websiteStatus={ctx.websiteStatus}
      isUpdatingStatus={ctx.isUpdatingStatus}
      onToggleAutoSave={ctx.onToggleAutoSave}
      onStatusChange={ctx.onStatusChange}
      onSave={ctx.onSave}
      onPreview={ctx.onPreview}
    />
  );
}

const PUCK_OVERRIDES: Partial<Overrides> = {
  componentOverlay: BlockResizeOverlay,
  iframe: EditorCanvasIframe,
  header: EditorHeaderOverride,
  headerActions: EditorHeaderActionsOverride,
};

export function PuckEditor({ websiteId }: { websiteId: string }) {
  const navigate = useNavigate();
  const router = useRouter();
  const initialPrimedWebsite = useMemo(() => peekPrimedWebsite(websiteId), [websiteId]);
  const [initialData, setInitialData] = useState<PuckPageData>(() =>
    initialPrimedWebsite ? normalizeWebsiteContent(initialPrimedWebsite.content) : DEFAULT_PAGE_DATA
  );
  const [autoSave, setAutoSave] = useState(() => loadAutoSavePreference(false));
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [websiteRecord, setWebsiteRecord] = useState<Website | null>(initialPrimedWebsite);
  const [websiteStatus, setWebsiteStatus] = useState<WebsitePublishStatus>(() =>
    initialPrimedWebsite ? normalizeWebsitePublishStatus(initialPrimedWebsite.status) : 'DRAFT'
  );
  const [pendingStatusTarget, setPendingStatusTarget] = useState<WebsitePublishStatus | null>(null);
  const [pendingDraftTitle, setPendingDraftTitle] = useState('');
  const [isUpdatingStatus, setIsUpdatingStatus] = useState(false);
  const [statusUpdateError, setStatusUpdateError] = useState<string | null>(null);
  const [isLoadingWebsite, setIsLoadingWebsite] = useState(!initialPrimedWebsite);
  const [websiteLoadError, setWebsiteLoadError] = useState<string | null>(null);

  const hadPrimedWebsiteRef = useRef(Boolean(initialPrimedWebsite));
  const latestDataRef = useRef<PuckPageData>(initialData);
  const getPuckRef = useRef<(() => PuckApi) | null>(null);
  const autoSaveRef = useRef(autoSave);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const websiteStatusRef = useRef<WebsitePublishStatus>(websiteStatus);
  const saveQueueRef = useRef<Promise<boolean>>(Promise.resolve(true));
  const [loadAttempt, setLoadAttempt] = useState(0);
  const hasUnsavedChanges = saveStatus !== 'saved';

  const registerGetPuck = useCallback((getter: () => PuckApi) => {
    getPuckRef.current = getter;
  }, []);

  const editorMetadata = useMemo<Record<string, unknown>>(
    () => ({ websiteId, isCmsEditor: true }),
    [websiteId]
  );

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
        const normalizedStatus = normalizeWebsitePublishStatus(website.status);
        websiteStatusRef.current = normalizedStatus;
        setWebsiteRecord(website);
        setWebsiteStatus(normalizedStatus);

        if (!hadPrimedWebsiteRef.current) {
          const pageData = normalizeWebsiteContent(website.content);
          latestDataRef.current = pageData;
          setInitialData(pageData);
          setSaveStatus('saved');
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled && !hadPrimedWebsiteRef.current) {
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
    setSaveStatus('saving');
    const pageData = latestDataRef.current;
    savePageData(pageData);

    const savePromise = saveQueueRef.current.then(async () => {
      try {
        const savedWebsite = await patchWebsite(websiteId, {
          content: pageData,
          status: websiteStatusRef.current,
        });
        const normalizedStatus = normalizeWebsitePublishStatus(savedWebsite.status);
        websiteStatusRef.current = normalizedStatus;
        setWebsiteRecord(savedWebsite);
        setWebsiteStatus(normalizedStatus);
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

  const handlePuckAction = useCallback((action: PuckAction) => {
    if (
      action.type !== 'insert' ||
      (action.componentType !== 'TextNode' && action.componentType !== 'LinkNode')
    ) {
      return;
    }

    const insertedId = action.id;
    if (!insertedId) {
      return;
    }

    queueMicrotask(() => {
      const puck = getPuckRef.current?.();
      if (!puck) {
        return;
      }

      const selector = puck.getSelectorForId(insertedId);
      const item = selector ? puck.getItemById(insertedId) : undefined;
      if (!selector || !item) {
        return;
      }

      const nextItem = resolveInsertedTemplateNodeDefaults(item);
      if (!nextItem) {
        return;
      }

      puck.dispatch({
        type: 'replace',
        destinationIndex: selector.index,
        destinationZone: selector.zone,
        data: nextItem,
        recordHistory: false,
      });
    });
  }, []);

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
      const updated = await patchWebsite(websiteId, {
        content: latestDataRef.current,
        status: 'DRAFT',
      });
      const nextStatus = normalizeWebsitePublishStatus(updated.status || 'DRAFT');
      websiteStatusRef.current = nextStatus;
      setWebsiteRecord(updated);
      setWebsiteStatus(nextStatus);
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

    const previewWindow = window.open('', '_blank');
    if (previewWindow) {
      previewWindow.opener = null;
    }

    if (await handleSave()) {
      if (previewWindow) {
        previewWindow.location.href = previewHref;
      } else {
        window.open(previewHref, '_blank', 'noopener,noreferrer');
      }
    } else {
      previewWindow?.close();
    }
  }, [handleSave, router, websiteId]);

  const handleSaveClick = useCallback(() => {
    void handleSave();
  }, [handleSave]);

  const handlePreviewClick = useCallback(() => {
    void handlePreview();
  }, [handlePreview]);

  const headerContextValue = useMemo<EditorHeaderContextValue>(
    () => ({
      autoSave,
      saveStatus,
      websiteStatus,
      isUpdatingStatus,
      onToggleAutoSave: handleAutoSaveToggle,
      onStatusChange: handleRequestStatusChange,
      onSave: handleSaveClick,
      onPreview: handlePreviewClick,
      registerGetPuck,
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
      registerGetPuck,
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
    <div className="relative h-dvh w-full">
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
      <EditorHeaderContext.Provider value={headerContextValue}>
        <Puck
          config={puckConfig as PuckCoreConfig}
          data={initialData}
          metadata={editorMetadata}
          iframe={PUCK_IFRAME_CONFIG}
          height="100dvh"
          _experimentalFullScreenCanvas
          _experimentalVirtualization
          onChange={handlePuckChange}
          onAction={handlePuckAction}
          overrides={PUCK_OVERRIDES}
        />
      </EditorHeaderContext.Provider>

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
