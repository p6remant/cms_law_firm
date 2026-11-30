import { useCallback, useEffect, useRef, useState } from 'react';
import { listEditorTemplates, type EditorTemplate } from '../api/template-api';

export interface UseTemplatesReturn {
  templates: EditorTemplate[];
  isLoading: boolean;
  error: string | null;
  refetch: () => Promise<void>;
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
      const loadedTemplates = await listEditorTemplates();
      if (isMountedRef.current && requestId === requestIdRef.current) {
        setTemplates(loadedTemplates);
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
    const requestId = ++requestIdRef.current;

    void listEditorTemplates()
      .then((loadedTemplates) => {
        if (!isCancelled && isMountedRef.current && requestId === requestIdRef.current) {
          setTemplates(loadedTemplates);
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
    };
  }, []);

  return { templates, isLoading, error, refetch };
}
