import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { getEditorTemplate, type EditorTemplate } from '@/features/editor/api/template-api';
import { createWebsite } from '@/features/editor/api/website-api';
import {
  buildRenamedWebsiteContent,
  getWebsiteTitle,
  prepareWebsiteContentForSave,
} from '@/features/editor/utils/website-upsert';

export interface UseCreateWebsiteFromTemplateReturn {
  isCreating: boolean;
  error: string | null;
  createFromTemplate: (template: EditorTemplate) => Promise<void>;
}

export function useCreateWebsiteFromTemplate(): UseCreateWebsiteFromTemplateReturn {
  const navigate = useNavigate();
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

      try {
        // Gallery cards may only hold a preview slice; always create from the full body.
        const fullTemplate = await getEditorTemplate(template.id);
        const preparedContent = prepareWebsiteContentForSave(fullTemplate.puckData);
        const initialTitle = getWebsiteTitle(
          { content: preparedContent },
          fullTemplate.name.trim() || 'Untitled'
        );
        const website = await createWebsite({
          name: initialTitle,
          content: buildRenamedWebsiteContent(preparedContent, initialTitle),
          status: 'DRAFT',
        });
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
    [navigate]
  );

  return { isCreating, error, createFromTemplate };
}
