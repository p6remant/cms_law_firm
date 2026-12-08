import { useCallback, useEffect, useRef, useState } from 'react';
import {
  listEditorTemplateCatalog,
  prefetchFullEditorTemplates,
  type EditorTemplate,
} from '../api/template-api';

export interface UseTemplatesReturn {
  templates: EditorTemplate[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
}

function scheduleIdlePrefetch(templates: EditorTemplate[]): () => void {
  if (typeof window === 'undefined' || templates.length === 0) {
    return () => undefined;
  }

  if ('requestIdleCallback' in window && typeof window.requestIdleCallback === 'function') {
    const idleId = window.requestIdleCallback(
      () => {
        prefetchFullEditorTemplates(templates);
      },
      { timeout: 800 }
    );
    return () => {
      window.cancelIdleCallback(idleId);
    };
  }

  const timer = globalThis.setTimeout(() => {
    prefetchFullEditorTemplates(templates);
  }, 120);
  return () => {
    clearTimeout(timer);
  };
}

export function useTemplates(): UseTemplatesReturn {
  const [templates, setTemplates] = useState<EditorTemplate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const isMountedRef = useRef(true);
  const requestIdRef = useRef(0);

  const refetch = useCallback(async () => {
    const requestId = ++requestIdRef.current;
    setIsLoading(true);
    setError(null);
    try {
      const loadedTemplates = await listEditorTemplateCatalog();
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setTemplates(loadedTemplates);
        prefetchFullEditorTemplates(loadedTemplates);
      }
    } catch (err: unknown) {
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setError(err instanceof Error ? err.message : 'Failed to load templates');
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
    let cancelIdle: () => void = () => undefined;
    const requestId = ++requestIdRef.current;

    void listEditorTemplateCatalog()
      .then((loadedTemplates) => {
        if (!isCancelled && isMountedRef.current && requestId === requestIdRef.current) {
          setTemplates(loadedTemplates);
          cancelIdle = scheduleIdlePrefetch(loadedTemplates);
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled && isMountedRef.current && requestId === requestIdRef.current) {
          setError(err instanceof Error ? err.message : 'Failed to load templates');
        }
      })
      .finally(() => {
        if (!isCancelled && isMountedRef.current && requestId === requestIdRef.current) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
      isMountedRef.current = false;
      cancelIdle();
    };
  }, []);

  return { templates, isLoading, error, refetch };
}
