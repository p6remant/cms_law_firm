import { createFileRoute, Link } from '@tanstack/react-router';
import { FolderKanban, Loader2, Plus, Trash2 } from 'lucide-react';
import { useCallback, useState } from 'react';
import { toast } from 'react-toastify';
import { DashboardShell } from '@/app/components/layout/DashboardShell';
import { PageContainer } from '@/app/components/layout/PageContainer';
import { PublishWebsiteModal } from '@/features/editor/components/PublishWebsiteModal';
import { WebsiteCard } from '@/features/editor/components/WebsiteCard';
import { useWebsites } from '@/features/editor/hooks/useWebsites';
import type { Website } from '@/features/editor/types';
import { getWebsiteTitle } from '@/features/editor/utils/website-upsert';

function DashboardPage() {
  const {
    websites,
    isLoading,
    error,
    deletingId,
    publishingId,
    renamingId,
    publishError,
    refetch,
    removeWebsite,
    publishWebsite,
    renameWebsite,
    clearPublishError,
  } = useWebsites();
  const [websiteToDelete, setWebsiteToDelete] = useState<{ id: string; title: string } | null>(
    null
  );
  const [websiteToPublish, setWebsiteToPublish] = useState<Website | null>(null);

  const currentlyPublishedWebsite = websiteToPublish
    ? (websites.find(
        (site) =>
          site.id !== websiteToPublish.id && site.status.trim().toUpperCase() === 'PUBLISHED'
      ) ?? null)
    : null;

  const handleOpenPublishModal = (website: Website) => {
    clearPublishError();
    setWebsiteToPublish(website);
  };

  const handleClosePublishModal = useCallback(() => {
    if (!publishingId) {
      clearPublishError();
      setWebsiteToPublish(null);
    }
  }, [publishingId, clearPublishError]);

  const handleConfirmPublish = async () => {
    if (!websiteToPublish || publishingId) {
      return;
    }
    const published = await publishWebsite(websiteToPublish);
    if (published) {
      toast.success(`"${getWebsiteTitle(published)}" is now published.`);
      setWebsiteToPublish(null);
    }
  };

  const handleRenameWebsite = async (website: Website, nextTitle: string): Promise<boolean> => {
    const updated = await renameWebsite(website, nextTitle);
    if (updated) {
      toast.success(`Renamed website to "${getWebsiteTitle(updated)}".`);
      return true;
    }
    toast.error('Failed to rename website. Please try again.');
    return false;
  };

  const handleConfirmDelete = async () => {
    if (!websiteToDelete || deletingId) {
      return;
    }
    const deleted = await removeWebsite(websiteToDelete.id);
    if (deleted) {
      setWebsiteToDelete(null);
    }
  };

  return (
    <DashboardShell activeSection="workspace">
      <PageContainer>
        <section>
          <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between sm:gap-4">
            <div>
              <h1 className="text-xl font-semibold text-slate-900">Workspace</h1>
              <p className="mt-1 text-sm text-slate-500">Create and manage your websites.</p>
            </div>
            <Link
              to="/editor"
              className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-slate-900 px-3 text-xs font-semibold text-white shadow-sm transition hover:bg-slate-800"
            >
              <Plus className="h-4 w-4" />
              Create Website
            </Link>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:gap-10 sm:grid-cols-2 lg:grid-cols-3 4xl:grid-cols-4">
            {websites.map((website) => (
              <WebsiteCard
                key={website.id}
                website={website}
                deleting={deletingId === website.id}
                publishing={publishingId === website.id}
                renaming={renamingId === website.id}
                onRename={(nextTitle) => handleRenameWebsite(website, nextTitle)}
                onPublish={() => {
                  handleOpenPublishModal(website);
                }}
                onDelete={() => {
                  setWebsiteToDelete({
                    id: website.id,
                    title: getWebsiteTitle(website),
                  });
                }}
              />
            ))}

            {isLoading && (
              <>
                {[0, 1, 2].map((item) => (
                  <div
                    key={item}
                    aria-label="Loading website"
                    className="aspect-[4/5] w-full max-w-[380px] justify-self-center overflow-hidden rounded-lg border border-slate-200 bg-white sm:max-w-none sm:justify-self-stretch"
                  >
                    <div className="h-full animate-pulse">
                      <div className="h-[68%] border-b border-slate-100 bg-slate-100" />
                      <div className="p-5">
                        <div className="h-5 w-2/3 rounded bg-slate-200" />
                        <div className="mt-3 h-3 w-1/3 rounded bg-slate-100" />
                        <div className="mt-6 flex gap-2.5">
                          <div className="h-10 w-10 rounded-md bg-slate-100" />
                          <div className="h-10 flex-1 rounded-md bg-slate-200" />
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </>
            )}
            {!isLoading && !error && websites.length === 0 && (
              <div className="col-span-full flex min-h-[calc(100vh-220px)] items-center justify-center px-6">
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-700">
                    <FolderKanban className="h-5 w-5" />
                  </div>
                  <h2 className="mt-4 text-sm font-semibold text-slate-900">No websites yet</h2>
                  <p className="mt-1 text-xs leading-relaxed text-slate-500">
                    Create your first website to start building.
                  </p>
                </div>
              </div>
            )}
            {error && (
              <div className="flex flex-col items-start justify-center gap-2 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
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
          </div>

          {websiteToDelete && (
            <div
              className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
              onClick={() => {
                if (!deletingId) {
                  setWebsiteToDelete(null);
                }
              }}
            >
              <div
                role="dialog"
                aria-modal="true"
                aria-labelledby="delete-website-modal-title"
                className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
                onClick={(event) => {
                  event.stopPropagation();
                }}
              >
                <div className="flex flex-col items-center text-center">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                    <Trash2 className="h-5 w-5" />
                  </div>
                  <div className="mt-3">
                    <h2
                      id="delete-website-modal-title"
                      className="text-base font-semibold text-slate-900"
                    >
                      Delete website?
                    </h2>
                    <p className="mt-1 text-xs leading-relaxed text-slate-500">
                      Are you sure you want to permanently delete &quot;{websiteToDelete.title}
                      &quot;? This action cannot be undone.
                    </p>
                  </div>
                </div>

                <div className="mt-6 flex items-center justify-end gap-2.5">
                  <button
                    type="button"
                    disabled={Boolean(deletingId)}
                    onClick={() => {
                      setWebsiteToDelete(null);
                    }}
                    className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(deletingId)}
                    onClick={() => {
                      void handleConfirmDelete();
                    }}
                    className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
                  >
                    {deletingId === websiteToDelete.id && (
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    )}
                    {deletingId === websiteToDelete.id ? 'Deleting...' : 'Delete'}
                  </button>
                </div>
              </div>
            </div>
          )}

          <PublishWebsiteModal
            website={websiteToPublish}
            currentlyPublishedWebsite={currentlyPublishedWebsite}
            isPublishing={websiteToPublish !== null && publishingId === websiteToPublish.id}
            error={publishError}
            onCancel={handleClosePublishModal}
            onConfirm={() => {
              void handleConfirmPublish();
            }}
          />
        </section>
      </PageContainer>
    </DashboardShell>
  );
}

export const Route = createFileRoute('/_authenticated/dashboard')({
  component: DashboardPage,
});
