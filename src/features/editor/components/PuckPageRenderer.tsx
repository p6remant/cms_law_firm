import { useEffect, useState } from 'react';
import { Render } from '@puckeditor/core';
import { puckConfig } from '@/features/editor/config/puck-config';
import type { PuckPageData } from '@/features/editor/types';
import { EDITOR_STORAGE_KEYS, loadSavedPageData } from '@/features/editor/utils/editor-storage';

export function PuckPageRenderer() {
  const [data, setData] = useState<PuckPageData>(() => loadSavedPageData());

  useEffect(() => {
    const handleStorage = (e: StorageEvent) => {
      if (e.key === EDITOR_STORAGE_KEYS.PAGE_DATA) {
        setData(loadSavedPageData());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  useEffect(() => {
    const pageTitle = data.root.props?.title;
    if (typeof pageTitle === 'string' && pageTitle.trim()) {
      document.title = pageTitle;
    } else {
      document.title = 'Untitled document';
    }
  }, [data]);

  const isEmpty = !Array.isArray(data.content) || data.content.length === 0;

  if (isEmpty) {
    return (
      <div className="flex min-h-screen w-full flex-col items-center justify-center bg-white px-4 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-neutral-900 sm:text-3xl">
          {data.root.props?.title || 'Untitled document'}
        </h1>
        <p className="mt-2 text-sm text-neutral-500">
          This page does not have any content yet. Add components in the editor and click Save.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen w-full bg-white">
      <Render config={puckConfig} data={data} />
    </div>
  );
}
