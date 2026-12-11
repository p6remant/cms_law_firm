import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { Eye, Loader2 } from 'lucide-react';
import { Render, type Config as PuckCoreConfig } from '@puckeditor/core';
import { createWebsite } from '@/features/editor/api/website-api';
import { puckConfig } from '@/features/editor/config/puck-config';
import type { EditorTemplate } from '@/features/editor/api/template-api';

export function TemplateCard({ template }: { template: EditorTemplate }) {
  const navigate = useNavigate();
  const isCreatingRef = useRef(false);
  const lifecycleRef = useRef(0);
  const [isCreating, setIsCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const colors = template.themeStyles.vars;
  const paperColor = colors['--color-paper'] ?? '#f7f6f2';
  const previewThemeStyle: CSSProperties = {
    ...(colors as CSSProperties),
    backgroundColor: paperColor,
  };
  const previewData = { ...template.puckData, content: template.puckData.content.slice(0, 6) };

  useEffect(() => {
    lifecycleRef.current += 1;
    return () => {
      lifecycleRef.current += 1;
    };
  }, []);

  const handleUseTemplate = async () => {
    if (isCreatingRef.current) {
      return;
    }

    const lifecycle = lifecycleRef.current;
    isCreatingRef.current = true;
    setIsCreating(true);
    setError(null);
    try {
      const website = await createWebsite({
        content: template.puckData,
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
  };

  return (
    <article
      className="relative isolate aspect-[4/5] w-full max-w-[380px] justify-self-center overflow-hidden rounded-lg border bg-slate-950 sm:max-w-none sm:justify-self-stretch"
      style={{ borderColor: colors['--color-line'] ?? '#dcd9d1' }}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 select-none overflow-hidden"
        style={previewThemeStyle}
      >
        <div className="absolute inset-0 overflow-hidden">
          <div className="origin-top-left" style={{ width: '278%', transform: 'scale(0.36)' }}>
            <Render config={puckConfig as PuckCoreConfig} data={previewData} />
          </div>
        </div>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0"
        style={{
          background:
            'linear-gradient(to bottom, rgba(0, 0, 0, 0) 32%, rgba(0, 0, 0, 0.45) 52%, rgba(0, 0, 0, 0.85) 76%, rgba(0, 0, 0, 0.96) 100%)',
        }}
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-0 h-[46%] backdrop-blur-[3px]"
        style={{
          maskImage: 'linear-gradient(to bottom, transparent 0%, black 35%)',
          WebkitMaskImage: 'linear-gradient(to bottom, transparent 0%, black 35%)',
        }}
      />

      <div className="absolute inset-x-0 bottom-0 z-10 p-5 text-white sm:p-6">
        <h2 className="font-serif text-2xl font-medium sm:text-3xl">{template.name}</h2>
        <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/80 sm:text-sm">
          {template.subtitle}
        </p>
        {error && (
          <p role="alert" className="mt-3 rounded-md bg-red-950/80 px-3 py-2 text-xs text-red-100">
            {error}
          </p>
        )}

        <div className="mt-4 flex items-center gap-2.5">
          <button
            type="button"
            aria-label="Preview template (not available yet)"
            title="Preview is not available yet"
            disabled
            className="inline-flex h-10 w-10 shrink-0 cursor-not-allowed items-center justify-center rounded-md border border-white/30 bg-white/10 text-white opacity-70"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              void handleUseTemplate();
            }}
            disabled={isCreating}
            className="inline-flex h-10 flex-1 cursor-pointer items-center justify-center gap-2 rounded-md bg-white px-5 text-sm font-semibold text-slate-950 transition-colors hover:bg-slate-100 disabled:cursor-wait disabled:opacity-70"
          >
            {isCreating && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {isCreating ? 'Creating website...' : 'Use template'}
          </button>
        </div>
      </div>
    </article>
  );
}
