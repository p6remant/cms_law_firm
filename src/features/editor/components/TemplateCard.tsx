import { type CSSProperties } from 'react';
import { Eye, Loader2 } from 'lucide-react';
import { Render, type Config as PuckCoreConfig } from '@puckeditor/core';
import { puckConfig } from '@/features/editor/config/puck-config';
import type { EditorTemplate } from '@/features/editor/api/template-api';
import { useCreateWebsiteFromTemplate } from '@/features/editor/hooks/useCreateWebsiteFromTemplate';

export interface TemplateCardProps {
  template: EditorTemplate;
  onPreview?: (template: EditorTemplate) => void;
}

export function TemplateCard({ template, onPreview }: TemplateCardProps) {
  const { isCreating, error, createFromTemplate } = useCreateWebsiteFromTemplate();
  const colors = template.themeStyles.vars;
  const paperColor = colors['--color-paper'] ?? '#f7f6f2';
  const previewThemeStyle: CSSProperties = {
    ...(colors as CSSProperties),
    backgroundColor: paperColor,
  };
  // Floating Contact is fixed viewport chrome — exclude it from thumbnails so
  // its body portal cannot paint FABs over the templates gallery shell.
  const previewData = {
    ...template.puckData,
    content: template.puckData.content
      .filter((node) => node.type !== 'FloatingContact')
      .slice(0, 6),
  };

  return (
    <article
      className="relative isolate aspect-[4/5] w-full max-w-[380px] justify-self-center overflow-hidden rounded-lg border bg-slate-950 sm:max-w-none sm:justify-self-stretch"
      style={{ borderColor: colors['--color-line'] ?? '#dcd9d1' }}
    >
      <div
        aria-hidden="true"
        data-cms-card-preview=""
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
            aria-label={`Preview ${template.subtitle}`}
            title="Preview template"
            disabled={!onPreview || isCreating}
            onClick={() => {
              onPreview?.(template);
            }}
            className="inline-flex h-10 w-10 shrink-0 cursor-pointer items-center justify-center rounded-md border border-white/30 bg-white/10 text-white transition-colors hover:bg-white/20 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Eye className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => {
              void createFromTemplate(template);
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
