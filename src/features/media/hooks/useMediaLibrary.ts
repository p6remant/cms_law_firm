import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteMedia,
  getMediaKind,
  listMedia,
  listMediaPage,
  uploadMedia,
} from '../api/media-api.ts';
import type { WebsiteMediaItem } from '../types.ts';

const SEARCH_DEBOUNCE_MS = 300;

export interface UseMediaLibraryResult {
  media: WebsiteMediaItem[];
  search: string;
  hasLoaded: boolean;
  isLoading: boolean;
  isLoadingMore: boolean;
  isUploading: boolean;
  deletingId: string | null;
  error: string | null;
  loadMoreError: string | null;
  hasNextPage: boolean;
  setSearch: (value: string) => void;
  retry: () => void;
  loadMore: () => Promise<void>;
  upload: (file: File) => Promise<boolean>;
  remove: (item: WebsiteMediaItem) => Promise<boolean>;
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

export function useMediaLibrary(enabled = true): UseMediaLibraryResult {
  const [media, setMedia] = useState<WebsiteMediaItem[]>([]);
  const [search, setSearchState] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');
  const [nextPage, setNextPage] = useState<string | null>(null);
  const [refreshVersion, setRefreshVersion] = useState(0);
  const [isLoading, setIsLoading] = useState(false);
  const [hasLoaded, setHasLoaded] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loadMoreError, setLoadMoreError] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(false);
  const requestIdRef = useRef(0);
  const loadingMoreRef = useRef(false);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      requestIdRef.current += 1;
    };
  }, []);

  useEffect(() => {
    const trimmedSearch = search.trim();
    if (!trimmedSearch || trimmedSearch === debouncedSearch) {
      return;
    }

    const timeoutId = window.setTimeout(() => {
      loadingMoreRef.current = false;
      setMedia([]);
      setNextPage(null);
      setError(null);
      setLoadMoreError(null);
      setIsLoading(true);
      setIsLoadingMore(false);
      setDebouncedSearch(trimmedSearch);
    }, SEARCH_DEBOUNCE_MS);

    return () => {
      window.clearTimeout(timeoutId);
    };
  }, [search, debouncedSearch]);

  useEffect(() => {
    if (!enabled) {
      return;
    }

    const requestId = ++requestIdRef.current;

    void listMedia(debouncedSearch)
      .then((page) => {
        if (isMountedRef.current && requestId === requestIdRef.current) {
          setMedia(page.results);
          setNextPage(page.next);
        }
      })
      .catch((requestError: unknown) => {
        if (isMountedRef.current && requestId === requestIdRef.current) {
          setError(errorMessage(requestError, 'Failed to load media.'));
        }
      })
      .finally(() => {
        if (isMountedRef.current && requestId === requestIdRef.current) {
          setIsLoading(false);
          setHasLoaded(true);
        }
      });

    return () => {
      if (requestId === requestIdRef.current) {
        requestIdRef.current += 1;
      }
    };
  }, [debouncedSearch, enabled, refreshVersion]);

  const setSearch = useCallback((value: string) => {
    setSearchState(value);
    if (!value.trim()) {
      loadingMoreRef.current = false;
      setDebouncedSearch('');
      setMedia([]);
      setNextPage(null);
      setError(null);
      setLoadMoreError(null);
      setIsLoading(true);
      setIsLoadingMore(false);
      setRefreshVersion((version) => version + 1);
    }
  }, []);

  const retry = useCallback(() => {
    setError(null);
    setLoadMoreError(null);
    setIsLoading(true);
    setIsLoadingMore(false);
    loadingMoreRef.current = false;
    setRefreshVersion((version) => version + 1);
  }, []);

  const loadMore = useCallback(async () => {
    if (!nextPage || loadingMoreRef.current || !isMountedRef.current) {
      return;
    }

    loadingMoreRef.current = true;
    const requestId = requestIdRef.current;
    setIsLoadingMore(true);
    setLoadMoreError(null);

    try {
      const page = await listMediaPage(nextPage);
      if (requestId === requestIdRef.current) {
        setMedia((current) => {
          const knownIds = new Set(current.map((item) => item.id));
          return [...current, ...page.results.filter((item) => !knownIds.has(item.id))];
        });
        setNextPage(page.next);
      }
    } catch (requestError: unknown) {
      if (requestId === requestIdRef.current) {
        setLoadMoreError(errorMessage(requestError, 'Failed to load more media.'));
      }
    } finally {
      loadingMoreRef.current = false;
      if (requestId === requestIdRef.current) {
        setIsLoadingMore(false);
      }
    }
  }, [nextPage]);

  const upload = useCallback(async (file: File): Promise<boolean> => {
    if (getMediaKind(file.name) === null) {
      setError('Choose an image or video file.');
      return false;
    }

    setIsUploading(true);
    setError(null);
    try {
      await uploadMedia(file);
      if (isMountedRef.current) {
        setIsLoading(true);
        setRefreshVersion((version) => version + 1);
      }
      return true;
    } catch (uploadError: unknown) {
      if (isMountedRef.current) {
        setError(errorMessage(uploadError, 'Failed to upload media.'));
      }
      return false;
    } finally {
      if (isMountedRef.current) {
        setIsUploading(false);
      }
    }
  }, []);

  const remove = useCallback(async (item: WebsiteMediaItem): Promise<boolean> => {
    setDeletingId(item.id);
    setError(null);
    try {
      await deleteMedia(item.id);
      if (isMountedRef.current) {
        setMedia((current) => current.filter((entry) => entry.id !== item.id));
      }
      return true;
    } catch (deleteError: unknown) {
      if (isMountedRef.current) {
        setError(errorMessage(deleteError, 'Failed to delete media.'));
      }
      return false;
    } finally {
      if (isMountedRef.current) {
        setDeletingId(null);
      }
    }
  }, []);

  return {
    media,
    search,
    hasLoaded,
    isLoading: isLoading || (enabled && !hasLoaded),
    isLoadingMore,
    isUploading,
    deletingId,
    error,
    loadMoreError,
    hasNextPage: nextPage !== null,
    setSearch,
    retry,
    loadMore,
    upload,
    remove,
  };
}
