import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Button, Puck, usePuck } from '@puckeditor/core';
import '@puckeditor/core/puck.css';
import { Check, Loader2, Pencil, Save } from 'lucide-react';
import { BlockResizeOverlay } from '@/features/editor/components/BlockResizeOverlay';
import { puckConfig } from '@/features/editor/config/puck-config';
import type { PuckPageData } from '@/features/editor/types';
import {
  loadAutoSavePreference,
  loadSavedPageData,
  saveAutoSavePreference,
  savePageData,
} from '@/features/editor/utils/editor-storage';

type SaveStatus = 'saved' | 'unsaved' | 'saving';

function EditorHeaderTitle({ className }: { className?: string }) {
  const { appState, dispatch } = usePuck();
  const currentTitle =
    typeof appState.data.root.props?.title === 'string' && appState.data.root.props.title.trim()
      ? appState.data.root.props.title
      : 'CMS Law Firm';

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
    const finalTitle = trimmed || 'CMS Law Firm';
    setIsEditing(false);

    if (finalTitle !== currentTitle) {
      dispatch({
        type: 'setData',
        data: (prevData) => ({
          ...prevData,
          root: {
            ...prevData.root,
            props: {
              ...prevData.root.props,
              title: finalTitle,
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

  return (
    <div
      className={`flex items-center justify-center gap-1.5 ${className ?? ''}`}
      style={{ alignSelf: 'center' }}
    >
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
          className="h-7 w-48 rounded border border-neutral-300 bg-white px-2 py-0.5 text-xs font-semibold text-neutral-800 shadow-xs outline-none transition focus:border-neutral-900 focus:ring-1 focus:ring-neutral-900 sm:w-64 md:w-80 sm:text-sm"
          placeholder="Page title"
          aria-label="Edit page title"
        />
      ) : (
        <button
          type="button"
          onClick={handleStartEdit}
          className="group flex max-w-[200px] items-center gap-1.5 rounded px-2 py-1 text-left text-xs font-semibold text-neutral-800 transition hover:bg-neutral-100 focus:outline-none focus:ring-1 focus:ring-neutral-400 sm:max-w-[320px] md:max-w-[420px] sm:text-sm"
          title="Click to rename page"
        >
          <span className="truncate">{currentTitle}</span>
          <Pencil className="h-3 w-3 shrink-0 text-neutral-400 opacity-60 transition group-hover:opacity-100" />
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
    <div className="flex items-center gap-2 sm:gap-3">
      {/* Save status badge */}
      <div className="hidden min-w-[70px] items-center gap-1.5 text-xs text-neutral-500 sm:flex">
        {saveStatus === 'saving' && (
          <>
            <Loader2 className="h-3.5 w-3.5 animate-spin text-neutral-600" />
            <span>Saving...</span>
          </>
        )}
        {saveStatus === 'saved' && (
          <>
            <Check className="h-3.5 w-3.5 text-emerald-600" />
            <span className="text-emerald-700">Saved</span>
          </>
        )}
        {saveStatus === 'unsaved' && (
          <>
            <span className="h-2 w-2 rounded-full bg-amber-500" />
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
        className="flex items-center gap-1.5 rounded-md border border-neutral-200 bg-white px-2 py-1 text-xs font-medium text-neutral-700 transition hover:bg-neutral-50 focus:outline-none focus:ring-1 focus:ring-neutral-400"
        title={autoSave ? 'Auto-save is enabled' : 'Auto-save is disabled'}
      >
        <span className="text-neutral-600">Auto-save</span>
        <span
          className={`relative inline-flex h-3.5 w-6 shrink-0 cursor-pointer rounded-full transition-colors duration-200 ease-in-out ${
            autoSave ? 'bg-emerald-600' : 'bg-neutral-300'
          }`}
        >
          <span
            className={`mt-[2px] pointer-events-none inline-block h-2.5 w-2.5 transform rounded-full bg-white shadow-xs transition duration-200 ease-in-out ${
              autoSave ? 'translate-x-2.5' : 'translate-x-0.5'
            }`}
          />
        </span>
      </button>

      {/* Preview button */}
      <Button variant="secondary" onClick={onPreview}>
        Preview
      </Button>

      {/* Save button (instead of Publish) */}
      <Button
        variant="primary"
        onClick={onSave}
        disabled={saveStatus === 'saving'}
        icon={<Save className="h-3.5 w-3.5" />}
      >
        Save
      </Button>
    </div>
  );
}

export function PuckEditor() {
  const [initialData] = useState<PuckPageData>(() => loadSavedPageData());
  const [autoSave, setAutoSave] = useState(() => loadAutoSavePreference());
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');

  const latestDataRef = useRef<PuckPageData>(initialData);
  const autoSaveRef = useRef(autoSave);
  const autoSaveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    autoSaveRef.current = autoSave;
  }, [autoSave]);

  useEffect(() => {
    return () => {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
    };
  }, []);

  const handleSave = useCallback(() => {
    setSaveStatus('saving');
    savePageData(latestDataRef.current);
    setTimeout(() => {
      setSaveStatus('saved');
    }, 250);
  }, []);

  const handleAutoSaveToggle = useCallback(
    (enabled: boolean) => {
      setAutoSave(enabled);
      autoSaveRef.current = enabled;
      saveAutoSavePreference(enabled);
      if (enabled) {
        handleSave();
      }
    },
    [handleSave]
  );

  const handlePuckChange = useCallback((data: unknown) => {
    const pageData = data as PuckPageData;
    latestDataRef.current = pageData;
    setSaveStatus('unsaved');

    if (autoSaveRef.current) {
      if (autoSaveTimerRef.current) {
        clearTimeout(autoSaveTimerRef.current);
      }
      autoSaveTimerRef.current = setTimeout(() => {
        setSaveStatus('saving');
        savePageData(pageData);
        setTimeout(() => {
          setSaveStatus('saved');
        }, 200);
      }, 1000);
    }
  }, []);

  const handlePreview = useCallback(() => {
    savePageData(latestDataRef.current);
    window.open('/preview', '_blank', 'noopener,noreferrer');
  }, []);

  return (
    <div className="h-dvh w-full">
      <Puck
        config={puckConfig}
        data={initialData}
        height="100dvh"
        _experimentalFullScreenCanvas
        onChange={handlePuckChange}
        overrides={{
          componentOverlay: BlockResizeOverlay,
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
                  const [toggle, titleEl, tools] = innerProps.children;
                  const titleClassName = React.isValidElement(titleEl)
                    ? (titleEl.props as { className?: string }).className
                    : undefined;

                  const editableTitle = (
                    <EditorHeaderTitle key="editor-title" className={titleClassName} />
                  );

                  const newInner = React.cloneElement(
                    inner,
                    {
                      style: {
                        ...innerProps.style,
                        paddingTop: '6px',
                        paddingBottom: '6px',
                        alignItems: 'center',
                      },
                    },
                    toggle,
                    editableTitle,
                    tools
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
              onSave={handleSave}
              onPreview={handlePreview}
            />
          ),
        }}
      />
    </div>
  );
}
