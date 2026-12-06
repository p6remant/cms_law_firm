import { useCallback, useEffect, useId, useMemo, useRef, useState, type ChangeEvent } from 'react';
import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { Images, Loader2, Trash2, User } from 'lucide-react';
import { toast } from 'react-toastify';
import { DropdownSelect, type DropdownOption } from '@/app/components/ui/DropdownSelect';
import {
  buildUpdateProfilePayload,
  resolveProfileImageUrl,
  updateAdminProfile,
  updateAdminProfileImage,
} from '@/features/auth/api/auth-api';
import {
  fullNameFieldSchema,
  GENDER_OPTIONS,
  genderFieldSchema,
  getFirstFieldError,
  phoneFieldSchema,
  profileImageFileSchema,
  updateProfileSchema,
  type UpdateProfileFormValues,
} from '@/features/auth/schemas';
import type { AdminUserProfile } from '@/features/auth/types';
import { ApiError } from '@/lib/api-client';

interface UpdateProfileFormProps {
  profile: AdminUserProfile;
  onProfileUpdated: (updated: AdminUserProfile) => void;
}

function toProfileFormValues(profile: AdminUserProfile): UpdateProfileFormValues {
  return {
    full_name: profile.full_name,
    phone: profile.phone,
    gender: profile.gender ?? '',
  };
}

function haveProfileFieldsChanged(
  values: UpdateProfileFormValues,
  baseline: AdminUserProfile
): boolean {
  const initial = toProfileFormValues(baseline);
  return (
    values.full_name.trim() !== initial.full_name.trim() ||
    values.phone.trim() !== initial.phone.trim() ||
    values.gender.trim() !== initial.gender.trim()
  );
}

export function UpdateProfileForm({ profile, onProfileUpdated }: UpdateProfileFormProps) {
  const navigate = useNavigate();
  const fileInputRef = useRef<HTMLInputElement>(null);
  const emailId = useId();

  const [pendingImageFile, setPendingImageFile] = useState<File | null>(null);
  const [localImagePreview, setLocalImagePreview] = useState<string | null>(null);
  const [imageError, setImageError] = useState<string | null>(null);
  const [failedImageSrc, setFailedImageSrc] = useState<string | null>(null);

  const clearStagedImage = useCallback(() => {
    setPendingImageFile(null);
    setImageError(null);
    setLocalImagePreview((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return null;
    });
  }, []);

  useEffect(() => {
    return () => {
      if (localImagePreview) {
        URL.revokeObjectURL(localImagePreview);
      }
    };
  }, [localImagePreview]);

  const genderOptions = useMemo<readonly DropdownOption[]>(() => {
    const existing = profile.gender?.trim();
    const values =
      existing && !GENDER_OPTIONS.some((option) => option.toLowerCase() === existing.toLowerCase())
        ? [...GENDER_OPTIONS, existing]
        : [...GENDER_OPTIONS];

    return values.map((option) => ({
      value: option,
      label: option,
    }));
  }, [profile.gender]);

  const form = useForm({
    defaultValues: toProfileFormValues(profile),
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: updateProfileSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        let latestProfile = profile;
        let latestMessage = 'Profile updated successfully.';
        const fieldsChanged = haveProfileFieldsChanged(value, profile);

        if (pendingImageFile) {
          const imageResult = await updateAdminProfileImage(pendingImageFile);
          latestProfile = imageResult.profile;
          latestMessage = imageResult.message;
          setFailedImageSrc(null);
        }

        if (fieldsChanged || !pendingImageFile) {
          const payload = buildUpdateProfilePayload(value, latestProfile);
          const profileResult = await updateAdminProfile(payload);
          latestProfile = profileResult.profile;
          latestMessage = profileResult.message;
        }

        clearStagedImage();
        onProfileUpdated(latestProfile);
        form.reset(toProfileFormValues(latestProfile));
        toast.success(latestMessage);
      } catch (err: unknown) {
        if (err instanceof ApiError && err.status === 401) {
          toast.error(err.message || 'Session expired. Please sign in again.');
          void navigate({ to: '/login' });
          return;
        }
        const message = err instanceof Error ? err.message : 'Failed to update profile.';
        toast.error(message);
      }
    },
  });

  const handleImageSelection = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file || form.state.isSubmitting) {
      return;
    }

    const parsedFile = profileImageFileSchema.safeParse(file);
    if (!parsedFile.success) {
      const message = getFirstFieldError(parsedFile.error.issues) ?? 'Invalid image file.';
      setImageError(message);
      toast.error(message);
      return;
    }

    const previewUrl = URL.createObjectURL(parsedFile.data);
    setImageError(null);
    setPendingImageFile(parsedFile.data);
    setLocalImagePreview((prev) => {
      if (prev) {
        URL.revokeObjectURL(prev);
      }
      return previewUrl;
    });
  };

  const handleCancel = () => {
    form.reset(toProfileFormValues(profile));
    clearStagedImage();
  };

  const resolvedServerAvatar = resolveProfileImageUrl(profile.profile);
  const activeAvatarSrc = localImagePreview ?? resolvedServerAvatar;
  const showAvatarImage = Boolean(activeAvatarSrc && activeAvatarSrc !== failedImageSrc);

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      noValidate
      className="max-w-3xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <h2 className="text-lg font-semibold text-slate-900">Update Profile</h2>

      {/* Profile Picture */}
      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <div className="mt-4">
            <p className="text-xs font-medium text-slate-600">Profile Picture</p>
            <p className="mt-0.5 text-xs italic text-slate-500">(Accepted format jpg, png)</p>

            <input
              ref={fileInputRef}
              type="file"
              accept=".jpg,.jpeg,.png,image/jpeg,image/png"
              onChange={handleImageSelection}
              className="hidden"
            />

            <div className="relative mt-3 inline-block">
              <button
                type="button"
                disabled={isSubmitting}
                aria-label="Upload profile picture"
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                className="group relative flex h-28 w-28 cursor-pointer items-center justify-center overflow-hidden rounded-full border border-slate-200 bg-slate-100 text-slate-500 transition hover:border-slate-300 focus:outline-none disabled:cursor-not-allowed"
              >
                {showAvatarImage && activeAvatarSrc ? (
                  <img
                    src={activeAvatarSrc}
                    alt={profile.full_name || 'Profile picture'}
                    onError={() => {
                      setFailedImageSrc(activeAvatarSrc);
                    }}
                    className="h-full w-full object-cover"
                  />
                ) : (
                  <User className="h-11 w-11 text-slate-400" aria-hidden="true" />
                )}

                <span className="absolute inset-0 flex items-center justify-center bg-slate-900/40 text-white opacity-0 transition-opacity group-hover:opacity-100">
                  <Images className="h-5 w-5" aria-hidden="true" />
                </span>
              </button>

              {pendingImageFile && (
                <button
                  type="button"
                  disabled={isSubmitting}
                  aria-label="Remove selected picture"
                  title="Remove selected picture"
                  onClick={clearStagedImage}
                  className="absolute top-0.5 right-0.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-slate-100/95 text-red-500 shadow-xs transition hover:bg-red-50 hover:text-red-600 disabled:cursor-not-allowed"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}

              <button
                type="button"
                disabled={isSubmitting}
                aria-label="Change profile picture"
                title="Choose from gallery"
                onClick={() => {
                  fileInputRef.current?.click();
                }}
                className="absolute right-0.5 bottom-0.5 inline-flex h-7 w-7 cursor-pointer items-center justify-center rounded-full border border-slate-200 bg-white text-slate-700 shadow-xs transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed"
              >
                <Images className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {imageError && <p className="mt-2 text-xs text-red-600">{imageError}</p>}
          </div>
        )}
      </form.Subscribe>

      {/* Fields Grid */}
      <div className="mt-6 grid grid-cols-1 gap-x-6 gap-y-5 sm:grid-cols-2">
        <div className="space-y-1.5">
          <label htmlFor={emailId} className="block text-xs font-medium text-slate-600">
            Email Address
          </label>
          <input
            id={emailId}
            type="email"
            value={profile.email}
            disabled
            readOnly
            className="h-10 w-full cursor-not-allowed rounded-lg border border-slate-200 bg-slate-100 px-3.5 text-sm text-slate-600"
          />
        </div>

        <form.Field name="full_name" validators={{ onBlur: fullNameFieldSchema }}>
          {(field) => {
            const errorMessage = getFirstFieldError(field.state.meta.errors);
            return (
              <div className="space-y-1.5">
                <label htmlFor={field.name} className="block text-xs font-medium text-slate-600">
                  Full Name <span className="text-red-500">*</span>
                </label>
                <input
                  id={field.name}
                  name={field.name}
                  type="text"
                  autoComplete="name"
                  aria-invalid={Boolean(errorMessage)}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    field.handleChange(event.target.value);
                  }}
                  placeholder="Enter your full name"
                  className={`h-10 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 transition placeholder:text-slate-400 focus:outline-none ${
                    errorMessage
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                {errorMessage && <p className="text-xs text-red-600">{errorMessage}</p>}
              </div>
            );
          }}
        </form.Field>

        <form.Field name="phone" validators={{ onBlur: phoneFieldSchema }}>
          {(field) => {
            const errorMessage = getFirstFieldError(field.state.meta.errors);
            return (
              <div className="space-y-1.5">
                <label htmlFor={field.name} className="block text-xs font-medium text-slate-600">
                  Phone Number
                </label>
                <input
                  id={field.name}
                  name={field.name}
                  type="tel"
                  autoComplete="tel"
                  aria-invalid={Boolean(errorMessage)}
                  value={field.state.value}
                  onBlur={field.handleBlur}
                  onChange={(event) => {
                    field.handleChange(event.target.value);
                  }}
                  placeholder="e.g. +9779800000000"
                  className={`h-10 w-full rounded-lg border bg-white px-3.5 text-sm text-slate-900 transition placeholder:text-slate-400 focus:outline-none ${
                    errorMessage
                      ? 'border-red-400 focus:border-red-500'
                      : 'border-slate-200 focus:border-slate-900'
                  }`}
                />
                {errorMessage && <p className="text-xs text-red-600">{errorMessage}</p>}
              </div>
            );
          }}
        </form.Field>

        <form.Field name="gender" validators={{ onBlur: genderFieldSchema }}>
          {(field) => {
            const errorMessage = getFirstFieldError(field.state.meta.errors);

            return (
              <div className="space-y-1.5">
                <label htmlFor={field.name} className="block text-xs font-medium text-slate-600">
                  Gender
                </label>
                <DropdownSelect
                  id={field.name}
                  name={field.name}
                  options={genderOptions}
                  value={field.state.value.trim()}
                  placeholder="Select gender"
                  allowClear
                  hasError={Boolean(errorMessage)}
                  onBlur={field.handleBlur}
                  onChange={(nextValue) => {
                    field.handleChange(nextValue);
                  }}
                />
                {errorMessage && <p className="text-xs text-red-600">{errorMessage}</p>}
              </div>
            );
          }}
        </form.Field>
      </div>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <div className="mt-8 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={handleCancel}
              className="inline-flex h-9 cursor-pointer items-center justify-center rounded-lg border border-slate-300 bg-white px-4 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex h-9 cursor-pointer items-center justify-center gap-2 rounded-lg bg-slate-900 px-5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSubmitting && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
              {isSubmitting ? 'Saving...' : 'Save Profile'}
            </button>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
