import { useEffect } from 'react';
import { AlertTriangle, Globe, Loader2 } from 'lucide-react';
import type { Website } from '@/features/editor/types';
import { getWebsiteTitle } from '@/features/editor/utils/website-upsert';

export interface PublishWebsiteModalProps {
  website: Website | null;
  currentlyPublishedWebsite?: Website | null;
  isPublishing: boolean;
  error: string | null;
  onCancel: () => void;
  onConfirm: () => void;
}

/**
 * Confirmation modal shown before publishing a website, explaining that
 * only one website can be live at a time and any currently published site
 * will be automatically unpublished.
 */
export function PublishWebsiteModal({
  website,
  currentlyPublishedWebsite = null,
  isPublishing,
  error,
  onCancel,
  onConfirm,
}: PublishWebsiteModalProps) {
  useEffect(() => {
    if (!website) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isPublishing) {
        event.preventDefault();
        onCancel();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [website, isPublishing, onCancel]);

  if (!website) {
    return null;
  }

  const websiteTitle = getWebsiteTitle(website);
  const isTargetAlreadyPublished = website.status.trim().toUpperCase() === 'PUBLISHED';

  let warningMessage: string;
  if (currentlyPublishedWebsite && currentlyPublishedWebsite.id !== website.id) {
    warningMessage = `Only one website can be published at a time. Publishing this site will automatically unpublish "${getWebsiteTitle(currentlyPublishedWebsite)}", which is currently live.`;
  } else if (isTargetAlreadyPublished) {
    warningMessage =
      'Only one website can be published at a time. This website is currently published; confirming will republish it as the active live site.';
  } else {
    warningMessage =
      'Only one website can be published at a time. If another website is currently published, it will be unpublished and this website will become the published one.';
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      onClick={() => {
        if (!isPublishing) {
          onCancel();
        }
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="publish-website-modal-title"
        aria-describedby="publish-website-modal-description"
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
            <h2 id="publish-website-modal-title" className="text-base font-semibold text-slate-900">
              Publish website?
            </h2>
            <p
              id="publish-website-modal-description"
              className="mt-1.5 text-xs leading-relaxed text-slate-500"
            >
              Publishing &quot;{websiteTitle}&quot; will make it the active live website.
            </p>
          </div>
        </div>

        <div className="mt-4 flex items-start gap-2.5 rounded-lg border border-amber-200 bg-amber-50/80 px-3.5 py-2.5 text-left text-xs leading-relaxed text-amber-900">
          <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-amber-600" aria-hidden="true" />
          <p>{warningMessage}</p>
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
            disabled={isPublishing}
            onClick={onCancel}
            className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="button"
            disabled={isPublishing}
            onClick={onConfirm}
            className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {isPublishing && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
            {isPublishing ? 'Publishing...' : 'Publish Website'}
          </button>
        </div>
      </div>
    </div>
  );
}
