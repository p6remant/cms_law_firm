import { useCallback, useEffect, useRef, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Loader2 } from 'lucide-react';
import { createWebsite } from '@/features/editor/api/website-api';
import { DEFAULT_PAGE_DATA } from '@/features/editor/utils/editor-storage';

export function CreateWebsiteRedirect() {
  const navigate = useNavigate();
  const websiteIdRef = useRef<string | null>(null);
  const isRequestInFlightRef = useRef(false);
  const [isCreating, setIsCreating] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const createAndOpenEditor = useCallback(async () => {
    if (isRequestInFlightRef.current) {
      return;
    }
    isRequestInFlightRef.current = true;

    try {
      let websiteId = websiteIdRef.current;
      if (!websiteId) {
        const website = await createWebsite({
          content: DEFAULT_PAGE_DATA,
          status: 'draft',
        });
        websiteId = website.id;
        websiteIdRef.current = websiteId;
      }

      await navigate({
        to: '/editor/$id',
        params: { id: websiteId },
        replace: true,
      });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Failed to create website');
      setIsCreating(false);
    } finally {
      isRequestInFlightRef.current = false;
    }
  }, [navigate]);

  useEffect(() => {
    if (isRequestInFlightRef.current) {
      return;
    }
    isRequestInFlightRef.current = true;

    void createWebsite({
      content: DEFAULT_PAGE_DATA,
      status: 'draft',
    })
      .then((website) => {
        websiteIdRef.current = website.id;
        return navigate({
          to: '/editor/$id',
          params: { id: website.id },
          replace: true,
        });
      })
      .catch((err: unknown) => {
        setError(err instanceof Error ? err.message : 'Failed to create website');
        setIsCreating(false);
      })
      .finally(() => {
        isRequestInFlightRef.current = false;
      });
  }, [navigate]);

  if (error) {
    return (
      <div className="flex h-dvh flex-col items-center justify-center gap-3 bg-slate-50 px-6 text-center">
        <p className="text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setIsCreating(true);
            void createAndOpenEditor();
          }}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Retry
        </button>
      </div>
    );
  }

  return (
    <div className="flex h-dvh items-center justify-center bg-slate-50 text-sm text-slate-600">
      <Loader2 className="mr-2 h-4 w-4 animate-spin" />
      {isCreating ? 'Creating website...' : 'Opening editor...'}
    </div>
  );
}
