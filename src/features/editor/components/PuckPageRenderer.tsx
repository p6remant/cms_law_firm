import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import { Render } from '@puckeditor/core/rsc';
import { publicPuckConfig } from '@/features/editor/config/public-puck-config';
import { validatePageDocument } from '@/features/editor/content-schema';
import { getWebsite, peekPrimedWebsite } from '@/features/editor/api/website-api';
import type { PuckPageData } from '@/features/editor/types';
import { isPreviewOrEditorContext } from '@/features/editor/utils/form-utils';
import {
  DEFAULT_PAGE_DATA,
  EDITOR_STORAGE_KEYS,
  loadSavedPageData,
} from '@/features/editor/utils/editor-storage';

function getPageTitle(data: PuckPageData): string {
  const title = data.root.props?.title;
  return typeof title === 'string' && title.trim() ? title.trim() : 'Untitled';
}

export function PuckPageRenderer({
  websiteId,
  isPreview,
}: {
  websiteId?: string;
  isPreview?: boolean;
}) {
  const primedWebsite = websiteId ? peekPrimedWebsite(websiteId) : null;
  const [data, setData] = useState<PuckPageData>(() => {
    if (primedWebsite) {
      return validatePageDocument(primedWebsite.content).data;
    }
    return websiteId ? DEFAULT_PAGE_DATA : validatePageDocument(loadSavedPageData()).data;
  });
  const [isLoading, setIsLoading] = useState(Boolean(websiteId) && !primedWebsite);
  const [error, setError] = useState<string | null>(null);
  const [loadAttempt, setLoadAttempt] = useState(0);

  useEffect(() => {
    if (!websiteId) {
      return;
    }

    let isCancelled = false;
    void getWebsite(websiteId)
      .then((website) => {
        if (!isCancelled) {
          setData(validatePageDocument(website.content).data);
        }
      })
      .catch((err: unknown) => {
        if (!isCancelled) {
          setError(err instanceof Error ? err.message : 'Failed to load website preview');
        }
      })
      .finally(() => {
        if (!isCancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      isCancelled = true;
    };
  }, [websiteId, loadAttempt]);

  useEffect(() => {
    if (websiteId) {
      return;
    }
    const handleStorage = (e: StorageEvent) => {
      if (e.key === EDITOR_STORAGE_KEYS.PAGE_DATA) {
        setData(validatePageDocument(loadSavedPageData()).data);
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, [websiteId]);

  useEffect(() => {
    document.title = getPageTitle(data);
  }, [data]);

  const resolvedIsPreview = isPreview ?? isPreviewOrEditorContext();
  const trimmedWebsiteId = websiteId?.trim() ?? '';
  const renderMetadata = useMemo<Record<string, unknown>>(
    () => ({
      ...(trimmedWebsiteId.length > 0 ? { websiteId: trimmedWebsiteId } : {}),
      ...(resolvedIsPreview ? { isPreview: true } : {}),
    }),
    [trimmedWebsiteId, resolvedIsPreview]
  );

  if (isLoading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-white text-sm text-neutral-600">
        Loading website preview...
      </div>
    );
  }

  if (error) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-white px-6 text-center">
        <p className="text-sm text-red-700">{error}</p>
        <button
          type="button"
          onClick={() => {
            setError(null);
            setIsLoading(true);
            setLoadAttempt((attempt) => attempt + 1);
          }}
          className="rounded-md bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800"
        >
          Retry
        </button>
      </div>
    );
  }

  const isEmpty = !Array.isArray(data.content) || data.content.length === 0;

  if (isEmpty) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-white px-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          {getPageTitle(data)}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          This page does not have any content yet. Add components in the editor and click Save.
        </p>
      </div>
    );
  }

  const rootThemeVars = data.root.props?.themeVars;
  const rootThemeStyle =
    rootThemeVars && typeof rootThemeVars === 'object' && !Array.isArray(rootThemeVars)
      ? (rootThemeVars as CSSProperties)
      : undefined;

  return (
    <div
      style={rootThemeStyle}
      className="min-h-screen w-full bg-white has-[[data-template-node]]:bg-paper has-[[data-template-node]]:text-ink has-[[data-template-node]]:antialiased"
    >
      <Render config={publicPuckConfig} data={data} metadata={renderMetadata} />
    </div>
  );
}
