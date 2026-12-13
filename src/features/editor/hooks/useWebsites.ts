import { useCallback, useEffect, useRef, useState } from 'react';
import {
  deleteWebsite,
  listWebsites,
  patchWebsite,
  publishWebsite as publishWebsiteApi,
} from '../api/website-api.ts';
import type { PublishWebsiteRequest, Website } from '../types.ts';
import { buildRenamedWebsiteContent, getWebsiteTitle } from '../utils/website-upsert.ts';

export interface UseWebsitesReturn {
  websites: Website[];
  isLoading: boolean;
  error: string | null;
  deletingId: string | null;
  publishingId: string | null;
  renamingId: string | null;
  publishError: string | null;
  refetch: () => Promise<void>;
  removeWebsite: (id: string) => Promise<boolean>;
  publishWebsite: (website: Website) => Promise<Website | null>;
  renameWebsite: (website: Website, nextTitle: string) => Promise<Website | null>;
  clearPublishError: () => void;
}

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export async function fetchActiveWebsites(): Promise<Website[]> {
  const data = await listWebsites();
  return data.filter((site) => !site.is_deleted);
}

export function buildPublishWebsitePayload(website: Website): PublishWebsiteRequest {
  const title = getWebsiteTitle(website, '');
  const payload: PublishWebsiteRequest = {
    status: 'PUBLISHED',
    template: website.template,
    is_deleted: website.is_deleted,
    deleted_at: website.deleted_at,
  };

  if (title) {
    payload.name = title;
  }

  if (Number.isInteger(website.version)) {
    payload.version = website.version;
  }

  if (isPlainRecord(website.content)) {
    payload.content = website.content;
  }

  return payload;
}

export function applyPublishedWebsiteFallback(
  websites: Website[],
  publishedWebsite: Website
): Website[] {
  return websites.map((site) => {
    if (site.id === publishedWebsite.id) {
      return publishedWebsite;
    }
    if (site.status.trim().toUpperCase() === 'PUBLISHED') {
      return { ...site, status: 'DRAFT' };
    }
    return site;
  });
}

export async function publishAndRefreshWebsites(website: Website): Promise<{
  publishedWebsite: Website;
  websites: Website[] | null;
}> {
  const publishedWebsite = await publishWebsiteApi(website.id, buildPublishWebsitePayload(website));

  try {
    const websites = await fetchActiveWebsites();
    return { publishedWebsite, websites };
  } catch {
    return { publishedWebsite, websites: null };
  }
}

/**
 * Queries the admin website list and provides refetch, publish, and delete operations.
 */
export function useWebsites(): UseWebsitesReturn {
  const [websites, setWebsites] = useState<Website[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [publishingId, setPublishingId] = useState<string | null>(null);
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [publishError, setPublishError] = useState<string | null>(null);

  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);
  const publishingIdRef = useRef<string | null>(null);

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

  const clearPublishError = useCallback(() => {
    setPublishError(null);
  }, []);

  const renameWebsite = useCallback(
    async (website: Website, nextTitle: string): Promise<Website | null> => {
      const trimmedTitle = nextTitle.trim();
      if (!trimmedTitle) {
        return null;
      }

      setRenamingId(website.id);
      setError(null);

      try {
        const updated = await patchWebsite(website.id, {
          name: trimmedTitle,
          content: buildRenamedWebsiteContent(website.content, trimmedTitle),
        });
        if (isMountedRef.current) {
          setWebsites((prev) => prev.map((site) => (site.id === updated.id ? updated : site)));
        }
        return updated;
      } catch (err: unknown) {
        if (isMountedRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to rename website');
        }
        return null;
      } finally {
        if (isMountedRef.current) {
          setRenamingId(null);
        }
      }
    },
    []
  );

  const publishWebsite = useCallback(async (website: Website): Promise<Website | null> => {
    if (publishingIdRef.current !== null) {
      return null;
    }

    publishingIdRef.current = website.id;
    setPublishingId(website.id);
    setPublishError(null);

    const refreshRequestId = ++requestIdRef.current;

    try {
      const { publishedWebsite, websites: refreshedWebsites } =
        await publishAndRefreshWebsites(website);

      if (isMountedRef.current) {
        if (refreshedWebsites !== null && refreshRequestId === requestIdRef.current) {
          setWebsites(refreshedWebsites);
        } else {
          setWebsites((prev) => applyPublishedWebsiteFallback(prev, publishedWebsite));
        }
      }

      return publishedWebsite;
    } catch (err: unknown) {
      if (isMountedRef.current) {
        setPublishError(err instanceof Error ? err.message : 'Failed to publish website');
      }
      return null;
    } finally {
      publishingIdRef.current = null;
      if (isMountedRef.current) {
        setPublishingId(null);
      }
    }
  }, []);

  return {
    websites,
    isLoading,
    error,
    deletingId,
    publishingId,
    renamingId,
    publishError,
    refetch: fetchWebsites,
    removeWebsite,
    publishWebsite,
    renameWebsite,
    clearPublishError,
  };
}
