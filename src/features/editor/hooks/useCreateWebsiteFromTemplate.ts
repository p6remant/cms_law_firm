import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { ensureFullEditorTemplate, type EditorTemplate } from '@/features/editor/api/template-api';
import { createWebsite, primeWebsiteCache } from '@/features/editor/api/website-api';

export interface UseCreateWebsiteFromTemplateReturn {
  isCreating: boolean;
  error: string | null;
  createFromTemplate: (template: EditorTemplate) => Promise<void>;
}

export function useCreateWebsiteFromTemplate(): UseCreateWebsiteFromTemplateReturn {
  const navigate = useNavigate();
  const router = useRouter();
  const isCreatingRef = useRef(false);
  const lifecycleRef = useRef(0);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    lifecycleRef.current += 1;
    return () => {
      lifecycleRef.current += 1;
    };
  }, []);

  const createFromTemplate = useCallback(
    async (template: EditorTemplate) => {
      if (isCreatingRef.current) {
        return;
      }

      const lifecycle = lifecycleRef.current;
      isCreatingRef.current = true;
      setIsCreating(true);
      setError(null);

      // Preload `/editor/$id` JS/CSS chunks in parallel with template & API resolution
      const editorPreloadPromise = router
        .preloadRoute({
          to: '/editor/$id',
          params: { id: 'preload' },
        })
        .catch(() => undefined);

      try {
        const fullTemplate = await ensureFullEditorTemplate(template);
        const [website] = await Promise.all([
          createWebsite({
            content: fullTemplate.puckData,
            status: 'DRAFT',
          }),
          editorPreloadPromise,
        ]);
        primeWebsiteCache(website);

        if (lifecycleRef.current !== lifecycle) {
          return;
        }
        try {
          await navigate({
            to: '/editor/$id',
            params: { id: website.id },
          });
        } catch (err: unknown) {
          if (lifecycleRef.current === lifecycle) {
            setError(
              `Website created, but the editor could not be opened: ${
                err instanceof Error ? err.message : 'Navigation failed.'
              }`
            );
          }
        }
      } catch (err: unknown) {
        if (lifecycleRef.current === lifecycle) {
          setError(err instanceof Error ? err.message : 'Failed to create website from template.');
        }
      } finally {
        isCreatingRef.current = false;
        if (lifecycleRef.current === lifecycle) {
          setIsCreating(false);
        }
      }
    },
    [navigate, router]
  );

  return { isCreating, error, createFromTemplate };
}
