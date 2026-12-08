import { lazy, Suspense, useEffect, useState } from 'react';
import { createFileRoute, useRouter } from '@tanstack/react-router';
import { DashboardShell } from '@/app/components/layout/DashboardShell';
import { PageContainer } from '@/app/components/layout/PageContainer';
import type { EditorTemplate } from '@/features/editor/api/template-api';
import { TemplateCard } from '@/features/editor/components/TemplateCard';
import { useTemplates } from '@/features/editor/hooks/useTemplates';

const TemplatePreviewModal = lazy(() =>
  import('@/features/editor/components/TemplatePreviewModal').then((mod) => ({
    default: mod.TemplatePreviewModal,
  }))
);

function TemplatesPage() {
  const router = useRouter();
  const { templates, isLoading, error, refetch } = useTemplates();
  const [selectedTemplate, setSelectedTemplate] = useState<EditorTemplate | null>(null);

  useEffect(() => {
    const warmEditorChunks = () => {
      void router
        .preloadRoute({
          to: '/editor/$id',
          params: { id: 'preload' },
        })
        .catch(() => undefined);
      void import('@/features/editor/components/TemplatePreviewModal').catch(() => undefined);
    };

    if ('requestIdleCallback' in window && typeof window.requestIdleCallback === 'function') {
      const idleId = window.requestIdleCallback(warmEditorChunks, { timeout: 1200 });
      return () => {
        window.cancelIdleCallback(idleId);
      };
    }

    const timer = globalThis.setTimeout(warmEditorChunks, 250);
    return () => {
      clearTimeout(timer);
    };
  }, [router]);

  return (
    <DashboardShell activeSection="templates">
      <PageContainer>
        <section>
          <div className="mb-7">
            <h1 className="text-xl font-semibold text-slate-900">Templates</h1>
            <p className="mt-1 text-sm text-slate-500">
              Browse the available website templates for your workspace.
            </p>
          </div>

          {isLoading && <p className="text-sm text-slate-500">Loading templates...</p>}
          {error && (
            <div className="flex flex-col items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              <p>{error}</p>
              <button
                type="button"
                onClick={() => {
                  void refetch();
                }}
                className="font-medium underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}
          {!isLoading && !error && (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-4">
              {templates.map((template) => (
                <TemplateCard
                  key={template.id}
                  template={template}
                  onPreview={setSelectedTemplate}
                />
              ))}
            </div>
          )}
        </section>
      </PageContainer>

      {selectedTemplate && (
        <Suspense fallback={null}>
          <TemplatePreviewModal
            template={selectedTemplate}
            onClose={() => {
              setSelectedTemplate(null);
            }}
          />
        </Suspense>
      )}
    </DashboardShell>
  );
}

export const Route = createFileRoute('/_authenticated/templates')({
  component: TemplatesPage,
});
