import { useEffect, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  FolderKanban,
  LayoutTemplate,
  LogOut,
  PanelLeftClose,
  PanelLeftOpen,
  User,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { fetchAdminProfile, logoutAdmin } from '@/features/auth/api/auth-api';
import type { AdminUserProfile } from '@/features/auth/types';
import { ApiError } from '@/lib/api-client';

type DashboardSection = 'workspace' | 'templates';

export function DashboardShell({
  activeSection,
  children,
}: {
  activeSection: DashboardSection;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [profile, setProfile] = useState<AdminUserProfile | null>(null);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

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

      <div className="flex flex-1">
        <aside
          className={`flex shrink-0 flex-col justify-between border-r border-slate-200 bg-white p-3 transition-all duration-200 ${
            isSidebarOpen ? 'w-60' : 'w-16'
          }`}
        >
          <nav className="space-y-1">
            <Link
              to="/dashboard"
              title="Workspace"
              className={`flex h-10 w-full items-center rounded-lg text-sm font-medium transition ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } ${
                activeSection === 'workspace'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <FolderKanban className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Workspace</span>}
            </Link>

            <Link
              to="/templates"
              title="Templates"
              className={`flex h-10 w-full items-center rounded-lg text-sm font-medium transition ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } ${
                activeSection === 'templates'
                  ? 'bg-slate-900 text-white'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`}
            >
              <LayoutTemplate className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Templates</span>}
            </Link>
          </nav>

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

        <main className="min-w-0 flex-1 p-6 sm:p-8">{children}</main>
      </div>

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
            onClick={(event) => {
              event.stopPropagation();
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
