import { Link } from '@tanstack/react-router';
import { Render, type Config as PuckCoreConfig } from '@puckeditor/core';
import { Eye, Loader2, Pencil, Trash2 } from 'lucide-react';
import { puckConfig } from '@/features/editor/config/puck-config';
import type { PuckPageData, Website } from '@/features/editor/types';
import { getWebsiteTitle, normalizeWebsiteContent } from '@/features/editor/utils/website-upsert';

export function WebsiteCard({
  website,
  deleting,
  onDelete,
}: {
  website: Website;
  deleting: boolean;
  onDelete: () => void;
}) {
  const data = normalizeWebsiteContent(website.content);
  const previewData: PuckPageData = {
    ...data,
    content: data.content.slice(0, 2),
  };

  return (
    <article className="group relative isolate aspect-[9/16] w-full max-w-[340px] overflow-hidden rounded-lg border border-slate-300 bg-slate-950">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 overflow-hidden bg-white has-[[data-template-node]]:bg-paper has-[[data-template-node]]:text-ink"
      >
        <div className="origin-top-left" style={{ width: '278%', transform: 'scale(0.36)' }}>
          <Render config={puckConfig as PuckCoreConfig} data={previewData} />
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(0, 0, 0, 0) 40%, rgba(0, 0, 0, 0.12) 56%, rgba(0, 0, 0, 0.48) 78%, rgba(0, 0, 0, 0.72) 100%)',
        }}
      />

      <button
        type="button"
        aria-label={`Delete ${getWebsiteTitle(website)}`}
        disabled={deleting}
        onClick={onDelete}
        className="absolute right-3 top-3 z-20 inline-flex h-9 w-9 items-center justify-center rounded-md border border-white/30 bg-slate-950/35 text-white opacity-0 backdrop-blur-sm transition-all hover:bg-red-600 group-hover:opacity-100 focus:opacity-100 disabled:cursor-not-allowed disabled:opacity-50"
      >
        {deleting ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : (
          <Trash2 className="h-4 w-4" aria-hidden="true" />
        )}
      </button>

      <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-white sm:p-6">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <h2 className="truncate font-serif text-2xl font-medium sm:text-3xl">
              {getWebsiteTitle(website)}
            </h2>
            <p className="mt-1 text-xs text-white/80 sm:text-sm">
              Updated {new Date(website.updated_at).toLocaleDateString()}
            </p>
          </div>
          <span className="shrink-0 rounded-full border border-white/25 bg-black/20 px-2.5 py-1 text-[11px] font-medium capitalize">
            {website.status}
          </span>
        </div>

        <div className="mt-4 flex items-center gap-2.5">
          <Link
            to="/preview/$id"
            params={{ id: website.id }}
            target="_blank"
            aria-label={`Preview ${getWebsiteTitle(website)}`}
            className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-md border border-white/30 bg-white/10 text-white transition-colors hover:bg-white/20"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </Link>
          <Link
            to="/editor/$id"
            params={{ id: website.id }}
            className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-md bg-white px-4 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100"
          >
            <Pencil className="h-4 w-4" aria-hidden="true" />
            Edit website
          </Link>
        </div>
      </div>
    </article>
  );
}
