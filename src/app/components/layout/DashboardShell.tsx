import { useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useNavigate } from '@tanstack/react-router';
import {
  ChevronUp,
  FolderKanban,
  LayoutTemplate,
  Loader2,
  LogOut,
  Mail,
  PanelLeftClose,
  PanelLeftOpen,
  User,
  UserCog,
} from 'lucide-react';
import { toast } from 'react-toastify';
import {
  fetchAdminProfile,
  logoutAdmin,
  resolveProfileImageUrl,
  subscribeToAdminProfileUpdates,
} from '@/features/auth/api/auth-api';
import type { AdminUserProfile } from '@/features/auth/types';
import { ApiError } from '@/lib/api-client';

type DashboardSection = 'workspace' | 'templates' | 'inquiries' | 'profile';

export function DashboardShell({
  activeSection,
  children,
}: {
  activeSection: DashboardSection;
  children: ReactNode;
}) {
  const navigate = useNavigate();
  const profileMenuRef = useRef<HTMLDivElement>(null);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [profile, setProfile] = useState<AdminUserProfile | null>(null);
  const [failedAvatarUrl, setFailedAvatarUrl] = useState<string | null>(null);
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const [isLogoutModalOpen, setIsLogoutModalOpen] = useState(false);
  const [isLoggingOut, setIsLoggingOut] = useState(false);

  useEffect(() => {
    const unsubscribe = subscribeToAdminProfileUpdates((updatedProfile) => {
      setProfile(updatedProfile);
    });

    if (activeSection === 'profile') {
      return unsubscribe;
    }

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
      unsubscribe();
    };
  }, [activeSection, navigate]);

  useEffect(() => {
    if (!isProfileOpen) {
      return;
    }

    const handleMouseDown = (event: MouseEvent) => {
      if (
        profileMenuRef.current &&
        event.target instanceof Node &&
        !profileMenuRef.current.contains(event.target)
      ) {
        setIsProfileOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsProfileOpen(false);
      }
    };

    document.addEventListener('mousedown', handleMouseDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleMouseDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isProfileOpen]);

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
  const avatarUrl = resolveProfileImageUrl(profile?.profile);
  const showAvatarImage = Boolean(avatarUrl && avatarUrl !== failedAvatarUrl);

  return (
    <div className="flex min-h-screen flex-col bg-slate-50 text-slate-900">
      <div className="flex min-h-screen flex-1">
        <aside
          className={`sticky top-0 z-30 flex h-screen shrink-0 flex-col border-r border-slate-200 bg-white transition-all duration-200 ${
            isSidebarOpen ? 'w-60' : 'w-16'
          }`}
        >
          <div
            className={`flex h-16 items-center ${
              isSidebarOpen ? 'justify-between px-4' : 'justify-center'
            }`}
          >
            {isSidebarOpen && (
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-800 text-base font-bold text-white">
                  C
                </div>
                <span className="text-lg font-bold tracking-tight text-slate-900">CMS</span>
              </div>
            )}
            <button
              type="button"
              onClick={() => {
                setIsSidebarOpen((prev) => !prev);
                setIsProfileOpen(false);
              }}
              aria-label={isSidebarOpen ? 'Collapse sidebar' : 'Expand sidebar'}
              className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
            >
              {isSidebarOpen ? (
                <PanelLeftClose className="h-4 w-4" />
              ) : (
                <PanelLeftOpen className="h-4 w-4" />
              )}
            </button>
          </div>

          <nav className="mt-5 space-y-1 px-3">
            <Link
              to="/dashboard"
              title="Workspace"
              className={`flex h-9 w-full items-center rounded-md text-xs font-normal transition ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } ${
                activeSection === 'workspace'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <FolderKanban className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Workspace</span>}
            </Link>

            <Link
              to="/templates"
              title="Templates"
              className={`flex h-9 w-full items-center rounded-md text-xs font-normal transition ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } ${
                activeSection === 'templates'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <LayoutTemplate className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Templates</span>}
            </Link>

            <Link
              to="/inquiries"
              title="Inquiries"
              className={`flex h-9 w-full items-center rounded-md text-xs font-normal transition ${
                isSidebarOpen ? 'gap-3 px-3' : 'justify-center px-0'
              } ${
                activeSection === 'inquiries'
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <Mail className="h-4 w-4 shrink-0" />
              {isSidebarOpen && <span className="truncate">Inquiries</span>}
            </Link>
          </nav>

          <div ref={profileMenuRef} className="relative mt-auto border-t border-slate-100 p-3">
            {isProfileOpen && (
              <div
                className={`absolute bottom-full z-30 mb-2 rounded-lg border border-slate-200 bg-white p-1.5 shadow-md ${
                  isSidebarOpen ? 'left-3 right-3' : 'left-12 w-52'
                }`}
              >
                <div className="border-b border-slate-100 px-3 py-2">
                  <p className="truncate text-xs font-medium text-slate-900">{displayName}</p>
                  {displayEmail && (
                    <p className="mt-0.5 truncate text-[11px] text-slate-500">{displayEmail}</p>
                  )}
                </div>

                <Link
                  to="/profile"
                  title="Profile Settings"
                  onClick={() => {
                    setIsProfileOpen(false);
                  }}
                  className={`mt-1 flex h-9 w-full items-center gap-2 rounded-md px-3 text-sm font-medium transition ${
                    activeSection === 'profile'
                      ? 'bg-slate-100 text-slate-900'
                      : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <UserCog className="h-4 w-4 shrink-0" />
                  <span>Profile</span>
                </Link>

                <button
                  type="button"
                  title="Logout"
                  disabled={isLoggingOut}
                  onClick={() => {
                    setIsProfileOpen(false);
                    setIsLogoutModalOpen(true);
                  }}
                  className="flex h-9 w-full cursor-pointer items-center gap-2 rounded-md px-3 text-sm font-medium text-slate-600 transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <LogOut className="h-4 w-4 shrink-0" />
                  <span>Logout</span>
                </button>
              </div>
            )}

            <button
              type="button"
              aria-expanded={isProfileOpen}
              onClick={() => {
                setIsProfileOpen((prev) => !prev);
              }}
              className={`flex h-11 w-full cursor-pointer items-center rounded-lg transition ${
                isSidebarOpen ? 'gap-2.5 px-2' : 'justify-center px-0'
              } ${
                activeSection === 'profile'
                  ? 'bg-slate-100 text-slate-900'
                  : 'text-slate-700 hover:bg-slate-100'
              }`}
            >
              <div className="flex h-8 w-8 shrink-0 items-center justify-center overflow-hidden rounded-full bg-slate-100 text-slate-700">
                {showAvatarImage && avatarUrl ? (
                  <img
                    src={avatarUrl}
                    alt={displayName}
                    onError={() => {
                      setFailedAvatarUrl(avatarUrl);
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-4 w-4" />
                )}
              </div>
              {isSidebarOpen && (
                <>
                  <div className="min-w-0 flex-1 text-left">
                    <p className="truncate text-xs font-medium text-slate-900">{displayName}</p>
                    {displayEmail && (
                      <p className="mt-0.5 truncate text-[11px] text-slate-500">{displayEmail}</p>
                    )}
                  </div>
                  <ChevronUp
                    className={`h-3.5 w-3.5 shrink-0 text-slate-400 transition-transform ${
                      isProfileOpen ? '' : 'rotate-180'
                    }`}
                  />
                </>
              )}
            </button>
          </div>
        </aside>

        <main className="min-w-0 flex-1 px-4 py-5 sm:px-6 sm:py-7 lg:px-8">{children}</main>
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
            <div className="flex flex-col items-center text-center">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-red-50 text-red-600">
                <LogOut className="h-5 w-5" />
              </div>
              <div className="mt-3">
                <h2 id="logout-modal-title" className="text-base font-semibold text-slate-900">
                  Confirm Logout
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">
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
                className="inline-flex cursor-pointer items-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-xs font-medium text-white transition hover:bg-red-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isLoggingOut && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                {isLoggingOut ? 'Logging out...' : 'Logout'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
