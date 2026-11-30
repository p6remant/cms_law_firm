import { useEffect, useState } from 'react';
import { createFileRoute, Link, useNavigate } from '@tanstack/react-router';
import {
  Eye,
  FolderKanban,
  LayoutTemplate,
  Loader2,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  Pencil,
  Plus,
  Trash2,
  User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { fetchAdminProfile, logoutAdmin } from '@/features/auth/api/auth-api';
import type { AdminUserProfile } from '@/features/auth/types';
import { useWebsites } from '@/features/editor/hooks/useWebsites';
import { getWebsiteTitle } from '@/features/editor/utils/website-upsert';
import { ApiError } from '@/lib/api-client';

type DashboardSection = 'workspace' | 'templates';

interface TemplateItem {
  id: string;
  name: string;
  description: string;
}

const TEMPLATES: TemplateItem[] = [
  {
    id: 'template-a',
    name: 'Template A',
    description: 'Modern website layout with hero banner, features section, and contact form.',
  },
  {
    id: 'template-b',
    name: 'Template B',
    description: 'Clean layout featuring team profiles, client testimonials, and FAQ section.',
  },
];

function DashboardPage() {
  const navigate = useNavigate();
  const [activeSection, setActiveSection] = useState<DashboardSection>('workspace');
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [profile, setProfile] = useState<AdminUserProfile | null>(null);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);
  const {
    websites,
    isLoading: isLoadingWebsites,
    error: websitesError,
    deletingId,
    refetch,
    removeWebsite,
  } = useWebsites();

  useEffect(() => {
    let isMounted = true;

    void fetchAdminProfile()
      .then((data) => {
        if (isMounted) {
          setProfile(data);
        }
      })
      .catch((err: unknown) => {
        if (err instanceof ApiError && err.status === 401) {
          toast.error(err.message || 'Session expired. Please sign in again.');
          void navigate({ to: '/login' });
          return;
        }
        if (err instanceof Error) {
          toast.error(err.message);
        }
      });

    return () => {
      isMounted = false;
    };
  }, [navigate]);

  const handleConfirmLogout = async () => {
    if (isLoggingOut) {
      return;
    }
    setIsLoggingOut(true);
    try {
      const response = await logoutAdmin();
      toast.success(response?.message ?? 'Logged out successfully.');
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Failed to log out.';
      toast.error(message);
    } finally {
      setIsLoggingOut(false);
      setIsLogoutModalOpen(false);
      await navigate({ to: '/login' });
    }
  };

  const displayName = profile?.full_name || 'Admin';
  const displayEmail = profile?.email ?? '';

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      {/* Top Navbar */}
      <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-slate-200 bg-white px-3.5 sm:px-6">
        <div className="flex items-center">
          <button
            type="button"
            onClick={() => {
              setIsSidebarOpen((prev) => !prev);
            }}
            aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
            className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg border border-slate-200 text-slate-600 transition hover:bg-slate-100 hover:text-slate-900"
          >
            {isSidebarOpen ? (
              <PanelLeftClose className="h-4 w-4" />
            ) : (
              <PanelLeftOpen className="h-4 w-4" />
            )}
          </button>
        </div>

        {/* Navbar Right End: User Profile Info */}
        <div className="flex items-center gap-2.5 px-2 py-1.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-slate-100 text-slate-700">
            <User className="h-4 w-4" />
          </div>
          <div className="text-left">
            <p className="text-xs leading-none font-medium text-slate-900">{displayName}</p>
            {displayEmail && (
              <p className="mt-0.5 text-[11px] leading-none text-slate-500">{displayEmail}</p>
            )}
          </div>
        </div>
      </header>

      {/* Body with Sidebar & Main Content */}
      <div className="flex flex-1">
        {/* Sidebar */}
        <aside
          className={`flex shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-3 transition-all duration-200 ${
            isSidebarOpen ? 'w-60' : 'w-16'
          }`}
        >
          <nav className="space-y-1">
            <button
              type="button"
              title="Workspace"
              onClick={() => {
                setActiveSection('workspace');
              }}
              className={`flex h-10 w-full cursor-pointer items-center rounded-lg text-sm font-medium transition ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } ${
                activeSection === 'workspace'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <FolderKanban className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Workspace</span>}
            </button>

            <button
              type="button"
              title="Templates"
              onClick={() => {
                setActiveSection('templates');
              }}
              className={`flex h-10 w-full cursor-pointer items-center rounded-lg text-sm font-medium transition ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } ${
                activeSection === 'templates'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <LayoutTemplate className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Templates</span>}
            </button>
          </nav>

          {/* Left Sidebar Footer: Logout Only */}
          <div className="border-t border-slate-200 pt-3">
            <button
              type="button"
              title="Logout"
              disabled={isLoggingOut}
              onClick={() => {
                setIsLogoutModalOpen(true);
              }}
              className={`flex h-10 w-full cursor-pointer items-center rounded-lg text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50 ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              }`}
            >
              <LogOut className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Logout</span>}
            </button>
          </div>
        </aside>

        {/* Main Content Area */}
        <main className="min-w-0 flex-1 p-6 sm:p-8">
          <div className="w-full">
            {activeSection === 'workspace' ? (
              <section>
                <div className="mb-6">
                  <h1 className="text-xl font-semibold text-slate-900">Workspace</h1>
                  <p className="mt-1 text-sm text-slate-500">Create and manage your websites.</p>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
                  <Link
                    to="/editor"
                    className="group flex min-h-56 cursor-pointer flex-col items-center justify-center rounded-xl border-2 border-dashed border-slate-300 bg-white p-6 text-center transition hover:border-slate-900 hover:bg-slate-50/60"
                  >
                    <div className="flex h-12 w-12 items-center justify-center rounded-full bg-slate-100 text-slate-700 transition group-hover:bg-slate-900 group-hover:text-white">
                      <Plus className="h-6 w-6" />
                    </div>
                    <h2 className="mt-4 text-base font-semibold text-slate-900">Create Website</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Start from scratch with the visual editor
                    </p>
                  </Link>

                  {websites.map((website) => (
                    <article
                      key={website.id}
                      className="flex min-h-56 flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 transition hover:border-slate-400 hover:shadow-sm"
                    >
                      <Link to="/editor/$id" params={{ id: website.id }} className="block flex-1">
                        <div>
                          <div className="mb-3 flex items-start justify-between gap-3">
                            <h2 className="truncate text-base font-semibold text-slate-900">
                              {getWebsiteTitle(website)}
                            </h2>
                            <span className="shrink-0 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium capitalize text-slate-600">
                              {website.status}
                            </span>
                          </div>
                          <p className="text-xs text-slate-500">
                            Updated {new Date(website.updated_at).toLocaleDateString()}
                          </p>
                        </div>
                      </Link>
                      <div className="mt-5 flex items-center justify-between border-t border-slate-100 pt-4">
                        <Link
                          to="/editor/$id"
                          params={{ id: website.id }}
                          className="inline-flex items-center gap-2 text-sm font-medium text-slate-700"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          Edit website
                        </Link>
                        <button
                          type="button"
                          aria-label={`Delete ${getWebsiteTitle(website)}`}
                          disabled={deletingId === website.id}
                          onClick={() => {
                            if (window.confirm(`Delete "${getWebsiteTitle(website)}"?`)) {
                              void removeWebsite(website.id);
                            }
                          }}
                          className="rounded-md p-2 text-slate-500 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {deletingId === website.id ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Trash2 className="h-4 w-4" />
                          )}
                        </button>
                      </div>
                    </article>
                  ))}

                  {isLoadingWebsites && (
                    <p className="self-center text-sm text-slate-500">Loading websites...</p>
                  )}
                  {websitesError && (
                    <div className="flex flex-col items-start justify-center gap-2 rounded-xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
                      <p>{websitesError}</p>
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
              </section>
            ) : (
              <section>
                <div className="mb-6">
                  <h1 className="text-xl font-semibold text-slate-900">Templates</h1>
                  <p className="mt-1 text-sm text-slate-500">
                    Choose a pre-built template to preview or customize in the editor.
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-6 sm:grid-cols-2">
                  {TEMPLATES.map((template) => (
                    <div
                      key={template.id}
                      className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:border-slate-300"
                    >
                      <div>
                        <div className="mb-4 flex h-40 items-center justify-center rounded-lg border border-slate-100 bg-slate-50">
                          <div className="text-center">
                            <LayoutTemplate className="mx-auto h-8 w-8 text-slate-400" />
                            <span className="mt-2 block text-xs font-medium text-slate-400">
                              {template.name} Preview
                            </span>
                          </div>
                        </div>

                        <h2 className="text-base font-semibold text-slate-900">{template.name}</h2>

                        <p className="mt-2 text-sm text-slate-600">{template.description}</p>
                      </div>

                      <div className="mt-5 flex items-center gap-3 border-t border-slate-100 pt-4">
                        <Link
                          to="/editor"
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white transition hover:bg-slate-800"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                          <span>Edit</span>
                        </Link>
                        <Link
                          to="/preview"
                          className="inline-flex flex-1 cursor-pointer items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 transition hover:bg-slate-50 hover:text-slate-900"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>Preview</span>
                        </Link>
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            )}
          </div>
        </main>
      </div>

      {/* Logout Confirmation Modal */}
      {isLogoutModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
          onClick={() => {
            if (!isLoggingOut) {
              setIsLogoutModalOpen(false);
            }
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="logout-modal-title"
            className="w-full max-w-sm rounded-xl border border-slate-200 bg-white p-6 shadow-lg"
            onClick={(e) => {
              e.stopPropagation();
            }}
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <LogOut className="h-5 w-5" />
              </div>
              <div>
                <h2 id="logout-modal-title" className="text-base font-semibold text-slate-900">
                  Confirm Logout
                </h2>
                <p className="mt-0.5 text-xs text-slate-500">
                  Are you sure you want to log out of your account?
                </p>
              </div>
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => {
                  setIsLogoutModalOpen(false);
                }}
                className="cursor-pointer rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isLoggingOut}
                onClick={() => {
                  void handleConfirmLogout();
                }}
                className="cursor-pointer rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

export const Route = createFileRoute('/_authenticated/dashboard')({
  component: DashboardPage,
});
