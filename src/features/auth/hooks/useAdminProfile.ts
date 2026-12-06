import { useCallback, useEffect, useState } from 'react';
import { useNavigate } from '@tanstack/react-router';
import { toast } from 'react-toastify';
import { fetchAdminProfile, notifyAdminProfileUpdated } from '@/features/auth/api/auth-api';
import type { AdminUserProfile } from '@/features/auth/types';
import { ApiError } from '@/lib/api-client';

export interface UseAdminProfileResult {
  profile: AdminUserProfile | null;
  isLoading: boolean;
  loadError: string | null;
  reloadProfile: () => Promise<void>;
  setUpdatedProfile: (updated: AdminUserProfile) => void;
}

export function useAdminProfile(): UseAdminProfileResult {
  const navigate = useNavigate();
  const [profile, setProfile] = useState<AdminUserProfile | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const setUpdatedProfile = useCallback((updated: AdminUserProfile) => {
    setProfile(updated);
    notifyAdminProfileUpdated(updated);
  }, []);

  const handleLoadFailure = useCallback(
    (err: unknown) => {
      if (err instanceof ApiError && err.status === 401) {
        toast.error(err.message || 'Session expired. Please sign in again.');
        void navigate({ to: '/login' });
        return;
      }
      const message = err instanceof Error ? err.message : 'Failed to load profile details.';
      setLoadError(message);
    },
    [navigate]
  );

  const reloadProfile = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);
    try {
      const data = await fetchAdminProfile();
      setUpdatedProfile(data);
    } catch (err: unknown) {
      handleLoadFailure(err);
    } finally {
      setIsLoading(false);
    }
  }, [handleLoadFailure, setUpdatedProfile]);

  useEffect(() => {
    let cancelled = false;

    fetchAdminProfile()
      .then((data) => {
        if (!cancelled) {
          setUpdatedProfile(data);
        }
      })
      .catch((err: unknown) => {
        if (!cancelled) {
          handleLoadFailure(err);
        }
      })
      .finally(() => {
        if (!cancelled) {
          setIsLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [handleLoadFailure, setUpdatedProfile]);

  return {
    profile,
    isLoading,
    loadError,
    reloadProfile,
    setUpdatedProfile,
  };
}
