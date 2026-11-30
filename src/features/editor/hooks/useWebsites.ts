import { useCallback, useEffect, useRef, useState } from 'react';
import { deleteWebsite, listWebsites } from '../api/website-api.ts';
import type { Website } from '../types.ts';

export interface UseWebsitesReturn {
  websites: Website[];
  isLoading: boolean;
  error: string | null;
  deletingId: string | null;
  refetch: () => Promise<void>;
  removeWebsite: (id: string) => Promise<boolean>;
}

async function fetchActiveWebsites(): Promise<Website[]> {
  const data = await listWebsites();
  return data.filter((site) => !site.is_deleted);
}

/**
 * Queries the admin website list and provides refetch and delete operations.
 */
export function useWebsites(): UseWebsitesReturn {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const fetchWebsites = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);

    try {
      const activeWebsites = await fetchActiveWebsites();
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setWebsites(activeWebsites);
      }
    } catch (err: unknown) {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load websites');
      }
    } finally {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setIsLoading(false);
      }
    }
  }, []);

  useEffect(() => {
    isMountedRef.current = true;
    let isCancelled = false;
    const requestId = ++requestIdRef.current;

    const shouldUpdate = () =>
      !isCancelled && isMountedRef.current && requestId === requestIdRef.current;

    async function loadInitialWebsites() {
      try {
        const activeWebsites = await fetchActiveWebsites();
        if (shouldUpdate()) {
          setWebsites(activeWebsites);
          setError(null);
        }
      } catch (err: unknown) {
        if (shouldUpdate()) {
          setError(err instanceof Error ? err.message : 'Failed to load websites');
        }
      } finally {
        if (shouldUpdate()) {
          setIsLoading(false);
        }
      }
    }

    void loadInitialWebsites();

    return () => {
      isCancelled = true;
      isMountedRef.current = false;
    };
  }, []);

  const removeWebsite = useCallback(async (id: string): Promise<boolean> => {
    setDeletingId(id);
    setError(null);

    try {
      await deleteWebsite(id);
      if (isMountedRef.current) {
        setWebsites((prev) => prev.filter((site) => site.id !== id));
      }
      return true;
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to delete website');
      }
      return false;
    } finally {
      if (isMountedRef.current) {
        setDeletingId(null);
      }
    }
  }, []);

  return {
    websites,
    isLoading,
    error,
    deletingId,
    refetch: fetchWebsites,
    removeWebsite,
  };
}
