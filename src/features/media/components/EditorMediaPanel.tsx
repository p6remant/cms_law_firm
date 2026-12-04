import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { Film, Image as ImageIcon, LoaderCircle, Search, Trash2, Upload, X } from 'lucide-react';
import { useMediaLibrary } from '../hooks/useMediaLibrary.ts';
import { getMediaKind, resolveMediaFileUrl } from '../api/media-api.ts';
import type { WebsiteMediaItem } from '../types.ts';

const INITIAL_SKELETONS = [0, 1];

function MediaSkeleton({ label = 'Loading media' }: { label?: string }) {
  return (
    <div
      role="status"
      aria-label={label}
      className="animate-pulse overflow-hidden rounded-md border border-slate-200 bg-white"
    >
      <div className="aspect-[4/3] bg-slate-100" />
      <div className="space-y-2 p-2.5">
        <div className="h-3 w-4/5 rounded bg-slate-200" />
        <div className="h-2.5 w-2/5 rounded bg-slate-100" />
      </div>
    </div>
  );
}

function MediaThumbnail({ item }: { item: WebsiteMediaItem }) {
  const [hasImageError, setHasImageError] = useState(false);
  const kind = getMediaKind(item.file);
  const fileUrl = resolveMediaFileUrl(item.file);

  if (kind === 'image' && fileUrl && !hasImageError) {
    return (
      <img
        src={fileUrl}
        alt={item.name}
        loading="lazy"
        onError={() => {
          setHasImageError(true);
        }}
        className="h-full w-full object-cover transition duration-200 group-hover:scale-[1.03]"
      />
    );
  }

  return (
    <div
      aria-label={kind === 'video' ? 'Video preview' : 'Image preview unavailable'}
      className={`flex h-full w-full items-center justify-center ${
        kind === 'video' ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-400'
      }`}
    >
      {kind === 'video' ? <Film className="h-7 w-7" /> : <ImageIcon className="h-7 w-7" />}
      {kind === 'video' && (
        <span className="absolute bottom-2 left-2 rounded bg-black/65 px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-white">
          VIDEO
        </span>
      )}
    </div>
  );
}

function MediaCard({
  item,
  isDeleting,
  isBusy,
  onDelete,
}: {
  item: WebsiteMediaItem;
  isDeleting: boolean;
  isBusy: boolean;
  onDelete: (item: WebsiteMediaItem) => void;
}) {
  return (
    <article className="group min-w-0 overflow-hidden rounded-md border border-slate-200 bg-white transition hover:border-slate-300">
      <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
        <MediaThumbnail item={item} />
        <button
          type="button"
          disabled={isBusy}
          aria-label={`Delete ${item.name}`}
          title="Delete media"
          onClick={() => {
            onDelete(item);
          }}
          className="absolute top-2 right-2 inline-flex h-7 w-7 items-center justify-center rounded-md border border-slate-200 bg-white/95 text-slate-600 transition hover:border-red-200 hover:bg-red-50 hover:text-red-600 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500 disabled:cursor-wait disabled:opacity-50"
        >
          {isDeleting ? (
            <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
          ) : (
            <Trash2 className="h-3.5 w-3.5" />
          )}
        </button>
      </div>
      <div className="min-w-0 p-2.5">
        <p className="truncate text-xs font-medium text-slate-800" title={item.name}>
          {item.name}
        </p>
        <p className="mt-1 text-[10px] font-medium uppercase tracking-wide text-slate-400">
          {getMediaKind(item.file)}
        </p>
      </div>
    </article>
  );
}

export function EditorMediaPanel() {
  const panelRef = useRef<HTMLElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);
  const [isPanelActive, setIsPanelActive] = useState(false);
  const [mediaToDelete, setMediaToDelete] = useState<WebsiteMediaItem | null>(null);

  useEffect(() => {
    const panel = panelRef.current;
    if (!panel || typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver((entries) => {
      if (entries.some((entry) => entry.isIntersecting)) {
        setIsPanelActive(true);
        observer.disconnect();
      }
    });
    observer.observe(panel);
    return () => {
      observer.disconnect();
    };
  }, []);

  const {
    media,
    search,
    hasLoaded,
    isLoading,
    isLoadingMore,
    isUploading,
    deletingId,
    error,
    loadMoreError,
    hasNextPage,
    setSearch,
    retry,
    loadMore,
    upload,
    remove,
  } = useMediaLibrary(isPanelActive);

  useEffect(() => {
    const root = scrollContainerRef.current;
    const target = loadMoreSentinelRef.current;
    if (!root || !target || !hasNextPage || isLoading || isLoadingMore || loadMoreError) {
      return;
    }
    if (typeof IntersectionObserver === 'undefined') {
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          void loadMore();
        }
      },
      { root, rootMargin: '120px 0px' }
    );
    observer.observe(target);
    return () => {
      observer.disconnect();
    };
  }, [hasNextPage, isLoading, isLoadingMore, loadMoreError, loadMore]);

  const handleUpload = async (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (file) {
      await upload(file);
      input.value = '';
    }
  };

  const handleDelete = (item: WebsiteMediaItem) => {
    setMediaToDelete(item);
  };

  const handleConfirmDelete = async () => {
    if (!mediaToDelete || deletingId) {
      return;
    }

    await remove(mediaToDelete);
    setMediaToDelete(null);
  };

  return (
    <section
      ref={panelRef}
      aria-labelledby="editor-media-panel-title"
      className="flex h-full min-h-0 flex-col bg-white"
    >
      <header className="shrink-0 border-b border-slate-200 px-4 pt-4 pb-3">
        <div className="mb-3 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <h2 id="editor-media-panel-title" className="text-sm font-semibold text-slate-900">
              Media library
            </h2>
            <p aria-live="polite" className="mt-0.5 text-xs text-slate-500">
              {String(media.length)} {media.length === 1 ? 'item' : 'items'}
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              fileInputRef.current?.click();
            }}
            disabled={isUploading}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-slate-900 px-3 text-xs font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-wait disabled:opacity-70"
          >
            {isUploading ? (
              <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <Upload className="h-3.5 w-3.5" />
            )}
            {isUploading ? 'Uploading' : 'Upload'}
          </button>
          <input
            ref={fileInputRef}
            type="file"
            accept="image/*,video/*"
            aria-label="Choose an image or video to upload"
            className="sr-only"
            onChange={(event) => {
              void handleUpload(event);
            }}
          />
        </div>

        <div className="relative">
          <Search
            aria-hidden="true"
            className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
          />
          <input
            type="text"
            value={search}
            onChange={(event) => {
              setSearch(event.target.value);
            }}
            placeholder="Search media"
            aria-label="Search media"
            className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-9 pl-9 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
          />
          {search.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setSearch('');
              }}
              aria-label="Clear media search"
              className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </header>

      <div
        ref={scrollContainerRef}
        aria-busy={isLoading || isLoadingMore}
        className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-4"
      >
        {error && (
          <div
            role="alert"
            className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
          >
            <p>{error}</p>
            {media.length === 0 && !isLoading && (
              <button
                type="button"
                onClick={retry}
                className="shrink-0 font-semibold underline underline-offset-2"
              >
                Retry
              </button>
            )}
          </div>
        )}

        <div className="grid grid-cols-2 gap-3">
          {isLoading && media.length === 0
            ? INITIAL_SKELETONS.map((item) => <MediaSkeleton key={item} />)
            : media.map((item) => (
                <MediaCard
                  key={item.id}
                  item={item}
                  isDeleting={deletingId === item.id}
                  isBusy={deletingId !== null}
                  onDelete={handleDelete}
                />
              ))}

          {isLoadingMore &&
            INITIAL_SKELETONS.map((item) => (
              <MediaSkeleton key={`more-${String(item)}`} label="Loading more media" />
            ))}
        </div>

        {!isLoading && hasLoaded && media.length === 0 && !error && (
          <div className="flex min-h-52 flex-col items-center justify-center px-4 text-center">
            <ImageIcon aria-hidden="true" className="h-6 w-6 text-slate-400" />
            <h3 className="mt-3 text-sm font-medium text-slate-600">
              {search.trim() ? 'No matching media' : 'Your library is empty'}
            </h3>
          </div>
        )}

        {loadMoreError && (
          <div role="alert" className="mt-3 text-center text-xs text-red-600">
            <p>{loadMoreError}</p>
            <button
              type="button"
              onClick={() => {
                void loadMore();
              }}
              className="mt-1 font-semibold underline underline-offset-2"
            >
              Try again
            </button>
          </div>
        )}

        <div ref={loadMoreSentinelRef} aria-hidden="true" className="h-1" />
      </div>

      {mediaToDelete && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          onClick={() => {
            if (!deletingId) {
              setMediaToDelete(null);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-media-modal-title"
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
            onClick={(event) => {
              event.stopPropagation();
            }}
          >
            <div className="flex flex-col items-center text-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <Trash2 className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <h2
                  id="delete-media-modal-title"
                  className="text-base font-semibold text-slate-900"
                >
                  Delete media?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
                  Are you sure you want to permanently delete &quot;{mediaToDelete.name}&quot;? This
                  action cannot be undone.
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => {
                  setMediaToDelete(null);
                }}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => {
                  void handleConfirmDelete();
                }}
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingId === mediaToDelete.id && (
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                )}
                {deletingId === mediaToDelete.id ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
