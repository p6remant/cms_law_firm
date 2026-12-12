import React, { createContext, useContext } from 'react';
import { Check, Loader2, Save } from 'lucide-react';

export type SaveStatus = 'saved' | 'unsaved' | 'saving';
export type WebsitePublishStatus = 'DRAFT' | 'PUBLISHED';

export interface EditorHeaderActionsValue {
  autoSave: boolean;
  saveStatus: SaveStatus;
  websiteStatus: WebsitePublishStatus;
  isUpdatingStatus: boolean;
  onToggleAutoSave: (enabled: boolean) => void;
  onStatusChange: (nextStatus: WebsitePublishStatus) => void;
  onSave: () => void;
  onPreview: () => void;
}

const EditorHeaderActionsContext = createContext<EditorHeaderActionsValue | null>(null);

export function EditorHeaderActionsProvider({
  value,
  children,
}: {
  value: EditorHeaderActionsValue;
  children: React.ReactNode;
}) {
  return (
    <EditorHeaderActionsContext.Provider value={value}>
      {children}
    </EditorHeaderActionsContext.Provider>
  );
}

export function EditorHeaderActions({
  autoSave,
  saveStatus,
  websiteStatus,
  isUpdatingStatus,
  onToggleAutoSave,
  onStatusChange,
  onSave,
  onPreview,
}: EditorHeaderActionsValue) {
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

export function EditorHeaderActionsOverride() {
  const value = useContext(EditorHeaderActionsContext);
  if (!value) {
    return <></>;
  }
  return <EditorHeaderActions {...value} />;
}
