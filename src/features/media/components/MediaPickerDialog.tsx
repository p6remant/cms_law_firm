import {
  type ChangeEvent,
  type DragEvent,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { Check, Image as ImageIcon, LoaderCircle, Search, Upload, X } from 'lucide-react';
import { getMediaKind, resolveMediaFileUrl } from '../api/media-api.ts';
import { useMediaLibrary } from '../hooks/useMediaLibrary.ts';
import type { WebsiteMediaItem } from '../types.ts';
import { MediaThumbnail } from './MediaThumbnail.tsx';
import { cn } from '@/lib/utils';

const IMAGE_ACCEPT =
  'image/jpeg,image/png,image/webp,image/gif,image/svg+xml,image/avif,.jpg,.jpeg,.png,.webp,.gif,.svg,.avif';
const SKELETONS = [0, 1, 2, 3, 4, 5];

type PickerTab = 'library' | 'upload';

export type MediaPickerDialogProps = {
  selectedUrl?: string;
  onSelect: (item: WebsiteMediaItem) => void;
  onClose: () => void;
};

function PickerSkeleton() {
  return (
    <div
      role="status"
      aria-label="Loading media"
      className="animate-pulse overflow-hidden rounded-md border border-slate-200 bg-white"
    >
      <div className="aspect-[4/3] bg-slate-100" />
      <div className="space-y-2 p-2.5">
        <div className="h-3 w-4/5 rounded bg-slate-200" />
      </div>
    </div>
  );
}

function isImageFile(file: File): boolean {
  if (getMediaKind(file.name) === 'image') {
    return true;
  }
  return file.type.startsWith('image/');
}

/**
 * Modal media picker used by image blocks. Supports choosing an existing image
 * from the firm media library or uploading a new image, then confirming it.
 */
export function MediaPickerDialog({ selectedUrl, onSelect, onClose }: MediaPickerDialogProps) {
  const titleId = useId();
  const searchRef = useRef<HTMLInputElement>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const loadMoreSentinelRef = useRef<HTMLDivElement>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [tab, setTab] = useState<PickerTab>('library');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [pendingUploadName, setPendingUploadName] = useState<string | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);

  const {
    media,
    search,
    hasLoaded,
    isLoading,
    isLoadingMore,
    isUploading,
    error,
    loadMoreError,
    hasNextPage,
    setSearch,
    retry,
    loadMore,
    upload,
  } = useMediaLibrary(true);

  const images = useMemo(
    () => media.filter((item) => getMediaKind(item.file) === 'image'),
    [media]
  );

  const matchedUrlItem = useMemo(() => {
    if (!selectedUrl) return null;
    return images.find((item) => resolveMediaFileUrl(item.file) === selectedUrl) ?? null;
  }, [images, selectedUrl]);

  const matchedUploadItem = useMemo(() => {
    if (!pendingUploadName) return null;
    return images.find((item) => item.name === pendingUploadName) ?? null;
  }, [images, pendingUploadName]);

  // The block's current image and a freshly uploaded image are fallback
  // selections; an explicit click always wins.
  const effectiveSelectedId = selectedId ?? matchedUploadItem?.id ?? matchedUrlItem?.id ?? null;
  const selectedItem = images.find((item) => item.id === effectiveSelectedId) ?? null;

  useEffect(() => {
    searchRef.current?.focus();
  }, []);

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        onClose();
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  useEffect(() => {
    const root = scrollContainerRef.current;
    const target = loadMoreSentinelRef.current;
    if (!root || !target || tab !== 'library' || !hasNextPage) return;
    if (isLoading || isLoadingMore || loadMoreError) return;
    if (typeof IntersectionObserver === 'undefined') return;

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
  }, [tab, hasNextPage, isLoading, isLoadingMore, loadMoreError, loadMore]);

  const handleUploadFile = async (file: File) => {
    if (!isImageFile(file)) {
      setUploadError('Unsupported file format. Please upload a JPG, PNG, WebP, GIF, or SVG image.');
      return;
    }

    setUploadError(null);
    const succeeded = await upload(file);
    if (!succeeded) return;

    setPendingUploadName(file.name);
    setSearch('');
    setTab('library');
  };

  const handleFileInputChange = (event: ChangeEvent<HTMLInputElement>) => {
    const input = event.currentTarget;
    const file = input.files?.[0];
    if (file) {
      void handleUploadFile(file);
    }
    input.value = '';
  };

  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    setIsDragging(false);
    if (isUploading) return;
    const file = event.dataTransfer.files[0];
    if (file) {
      void handleUploadFile(file);
    }
  };

  const handleConfirm = () => {
    if (!selectedItem) return;
    onSelect(selectedItem);
  };

  return (
    <div
      className="fixed inset-0 z-[10000] flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      onMouseDown={() => {
        onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[85vh] w-full max-w-3xl flex-col overflow-hidden rounded-xl border border-slate-200 bg-white shadow-lg"
        onMouseDown={(event) => {
          event.stopPropagation();
        }}
      >
        <header className="flex shrink-0 items-start justify-between gap-3 border-b border-slate-200 px-5 py-4">
          <div className="min-w-0">
            <h2 id={titleId} className="text-base font-semibold text-slate-900">
              Choose image
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Pick an image from your media library or upload a new one.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close image picker"
            className="inline-flex h-8 w-8 shrink-0 cursor-pointer items-center justify-center rounded-md text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900"
          >
            <X className="h-4 w-4" />
          </button>
        </header>

        <div role="tablist" aria-label="Image source" className="flex shrink-0 gap-1 px-5 pt-3">
          {(
            [
              { id: 'library', label: 'Media library' },
              { id: 'upload', label: 'Upload new' },
            ] as const
          ).map((option) => (
            <button
              key={option.id}
              type="button"
              role="tab"
              aria-selected={tab === option.id}
              onClick={() => {
                setTab(option.id);
              }}
              className={cn(
                'rounded-t-md border-b-2 px-3 py-2 text-xs font-semibold transition',
                tab === option.id
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              )}
            >
              {option.label}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-hidden border-t border-slate-200">
          {tab === 'library' ? (
            <div className="flex h-full min-h-0 flex-col">
              <div className="shrink-0 px-5 pt-4">
                <div className="relative">
                  <Search
                    aria-hidden="true"
                    className="pointer-events-none absolute top-1/2 left-3 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                  />
                  <input
                    ref={searchRef}
                    type="text"
                    value={search}
                    onChange={(event) => {
                      setSearch(event.target.value);
                    }}
                    placeholder="Search images"
                    aria-label="Search images"
                    className="h-9 w-full rounded-lg border border-slate-200 bg-slate-50 pr-9 pl-9 text-xs text-slate-900 transition placeholder:text-slate-400 focus:border-emerald-600 focus:bg-white focus:outline-none"
                  />
                  {search.length > 0 && (
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                      }}
                      aria-label="Clear image search"
                      className="absolute top-1/2 right-2 inline-flex h-6 w-6 -translate-y-1/2 items-center justify-center rounded-md text-slate-400 transition hover:bg-slate-200 hover:text-slate-700 focus-visible:outline-2 focus-visible:outline-emerald-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>

              <div
                ref={scrollContainerRef}
                aria-busy={isLoading || isLoadingMore}
                className="min-h-0 flex-1 overflow-y-auto overscroll-contain p-5"
              >
                {error && (
                  <div
                    role="alert"
                    className="mb-3 flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                  >
                    <p>{error}</p>
                    {images.length === 0 && !isLoading && (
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

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                  {isLoading && images.length === 0
                    ? SKELETONS.map((item) => <PickerSkeleton key={item} />)
                    : images.map((item) => {
                        const isSelected = effectiveSelectedId === item.id;
                        return (
                          <button
                            key={item.id}
                            type="button"
                            aria-pressed={isSelected}
                            aria-label={`Use ${item.name}`}
                            onClick={() => {
                              setSelectedId(item.id);
                            }}
                            className={cn(
                              'group relative min-w-0 overflow-hidden rounded-md border bg-white text-left transition',
                              isSelected
                                ? 'border-slate-900 ring-2 ring-slate-900 ring-offset-1'
                                : 'border-slate-200 hover:border-slate-300'
                            )}
                          >
                            <div className="relative aspect-[4/3] overflow-hidden bg-slate-100">
                              <MediaThumbnail item={item} />
                              {isSelected && (
                                <span className="absolute top-2 right-2 inline-flex h-6 w-6 items-center justify-center rounded-full bg-slate-900 text-white shadow">
                                  <Check className="h-3.5 w-3.5" />
                                </span>
                              )}
                            </div>
                            <span className="block truncate p-2.5 text-xs font-medium text-slate-800">
                              {item.name}
                            </span>
                          </button>
                        );
                      })}

                  {isLoadingMore &&
                    SKELETONS.slice(0, 3).map((item) => (
                      <PickerSkeleton key={`more-${String(item)}`} />
                    ))}
                </div>

                {!isLoading && hasLoaded && images.length === 0 && !error && (
                  <div className="flex min-h-52 flex-col items-center justify-center px-4 text-center">
                    <ImageIcon aria-hidden="true" className="h-6 w-6 text-slate-400" />
                    <h3 className="mt-3 text-sm font-medium text-slate-600">
                      {search.trim() ? 'No matching images' : 'Your library is empty'}
                    </h3>
                    <button
                      type="button"
                      onClick={() => {
                        setTab('upload');
                      }}
                      className="mt-3 text-xs font-semibold text-emerald-700 underline underline-offset-2"
                    >
                      Upload an image
                    </button>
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
            </div>
          ) : (
            <div className="h-full overflow-y-auto p-5">
              <input
                ref={fileInputRef}
                type="file"
                accept={IMAGE_ACCEPT}
                aria-label="Choose an image to upload"
                className="sr-only"
                onChange={handleFileInputChange}
              />
              <div
                onDragOver={(event) => {
                  event.preventDefault();
                  if (!isUploading) {
                    setIsDragging(true);
                  }
                }}
                onDragLeave={(event) => {
                  event.preventDefault();
                  setIsDragging(false);
                }}
                onDrop={handleDrop}
                className={cn(
                  'flex flex-col items-center justify-center rounded-xl border border-dashed px-6 py-12 text-center transition',
                  isDragging ? 'border-slate-900 bg-slate-100' : 'border-slate-300 bg-slate-50/70'
                )}
              >
                <div className="flex h-12 w-12 items-center justify-center rounded-full border border-slate-200 bg-white text-slate-500">
                  {isUploading ? (
                    <LoaderCircle className="h-5 w-5 animate-spin" />
                  ) : (
                    <Upload className="h-5 w-5" />
                  )}
                </div>
                <p className="mt-4 text-sm font-semibold text-slate-800">
                  {isUploading ? 'Uploading image...' : 'Drop an image here'}
                </p>
                <p className="mt-1 text-xs text-slate-500">JPG, PNG, WebP, GIF, SVG, or AVIF.</p>
                <button
                  type="button"
                  disabled={isUploading}
                  onClick={() => {
                    fileInputRef.current?.click();
                  }}
                  className="mt-4 inline-flex h-9 items-center gap-1.5 rounded-lg bg-slate-900 px-4 text-xs font-semibold text-white transition hover:bg-slate-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-slate-900 disabled:cursor-wait disabled:opacity-70"
                >
                  <Upload className="h-3.5 w-3.5" />
                  Browse files
                </button>
              </div>

              {uploadError && (
                <p role="alert" className="mt-3 text-xs font-medium text-rose-600">
                  {uploadError}
                </p>
              )}

              {error && (
                <div
                  role="alert"
                  className="mt-3 rounded-lg border border-red-200 bg-red-50 p-3 text-xs text-red-700"
                >
                  <p>{error}</p>
                </div>
              )}
            </div>
          )}
        </div>

        <footer className="flex shrink-0 items-center justify-between gap-3 border-t border-slate-200 px-5 py-3">
          <p className="min-w-0 truncate text-xs text-slate-500">
            {selectedItem ? `Selected: ${selectedItem.name}` : 'No image selected'}
          </p>
          <div className="flex shrink-0 items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50"
            >
              Cancel
            </button>
            <button
              type="button"
              disabled={!selectedItem}
              onClick={handleConfirm}
              className="cursor-pointer rounded-lg bg-slate-900 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Use image
            </button>
          </div>
        </footer>
      </div>
    </div>
  );
}
