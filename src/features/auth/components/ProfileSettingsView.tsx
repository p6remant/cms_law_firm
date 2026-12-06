import { useState } from 'react';
import { useNavigate, useRouter } from '@tanstack/react-router';
import { ChevronLeft } from 'lucide-react';
import { ChangePasswordForm } from '@/features/auth/components/ChangePasswordForm';
import { UpdateProfileForm } from '@/features/auth/components/UpdateProfileForm';
import { useAdminProfile } from '@/features/auth/hooks/useAdminProfile';

type ProfileTab = 'profile' | 'password';

const PROFILE_TABS: readonly { id: ProfileTab; label: string }[] = [
  { id: 'profile', label: 'Profile Information' },
  { id: 'password', label: 'Change Password' },
];

function ProfileFormSkeleton() {
  return (
    <div
      className="max-w-3xl animate-pulse rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
      aria-label="Loading profile"
    >
      <div className="h-6 w-36 rounded bg-slate-200" />
      <div className="mt-5 space-y-1.5">
        <div className="h-3.5 w-24 rounded bg-slate-200" />
        <div className="h-3 w-36 rounded bg-slate-100" />
      </div>
      <div className="mt-4 h-28 w-28 rounded-full bg-slate-200" />
      <div className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2">
        <div className="h-10 rounded-lg bg-slate-100" />
        <div className="h-10 rounded-lg bg-slate-100" />
        <div className="h-10 rounded-lg bg-slate-100" />
        <div className="h-10 rounded-lg bg-slate-100" />
      </div>
    </div>
  );
}

export function ProfileSettingsView() {
  const navigate = useNavigate();
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<ProfileTab>('profile');
  const { profile, isLoading, loadError, reloadProfile, setUpdatedProfile } = useAdminProfile();

  const handleBack = () => {
    if (typeof window !== 'undefined' && window.history.length > 1) {
      router.history.back();
      return;
    }
    void navigate({ to: '/dashboard' });
  };

  return (
    <section className="space-y-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={handleBack}
          className="inline-flex cursor-pointer items-center gap-1 text-sm font-medium text-slate-700 transition hover:text-slate-900"
        >
          <ChevronLeft className="h-4 w-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <h1 className="text-lg font-semibold text-slate-900">My Profile</h1>
      </div>

      <div
        role="tablist"
        aria-label="Profile sections"
        className="inline-flex border-b border-slate-200"
      >
        {PROFILE_TABS.map((tab) => {
          const isActive = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setActiveTab(tab.id);
              }}
              className={`-mb-px cursor-pointer border-b-2 px-4 pb-2.5 text-sm font-medium transition ${
                isActive
                  ? 'border-slate-900 text-slate-900'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {tab.label}
            </button>
          );
        })}
      </div>

      {activeTab === 'profile' && (
        <>
          {isLoading && <ProfileFormSkeleton />}

          {!isLoading && loadError && (
            <div className="flex max-w-3xl flex-col items-start gap-2 rounded-2xl border border-red-200 bg-red-50 p-5 text-sm text-red-700">
              <p>{loadError}</p>
              <button
                type="button"
                onClick={() => {
                  void reloadProfile();
                }}
                className="cursor-pointer font-medium underline underline-offset-2"
              >
                Retry
              </button>
            </div>
          )}

          {!isLoading && !loadError && profile && (
            <UpdateProfileForm
              key={profile.id}
              profile={profile}
              onProfileUpdated={setUpdatedProfile}
            />
          )}
        </>
      )}

      {activeTab === 'password' && <ChangePasswordForm />}
    </section>
  );
}
