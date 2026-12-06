import { useState } from 'react';
import { revalidateLogic, useForm } from '@tanstack/react-form';
import { useNavigate } from '@tanstack/react-router';
import { Eye, EyeOff, Loader2 } from 'lucide-react';
import { toast } from 'react-toastify';
import { changeAdminPassword } from '@/features/auth/api/auth-api';
import {
  changePasswordSchema,
  confirmPasswordFieldSchema,
  getFirstFieldError,
  newPasswordFieldSchema,
  oldPasswordFieldSchema,
  type ChangePasswordFormValues,
} from '@/features/auth/schemas';
import { ApiError } from '@/lib/api-client';

const DEFAULT_PASSWORD_VALUES: ChangePasswordFormValues = {
  old_password: '',
  new_password: '',
  confirm_password: '',
};

interface PasswordFieldInputProps {
  id: string;
  label: string;
  placeholder: string;
  autoComplete: 'current-password' | 'new-password';
  value: string;
  errorMessage: string | null;
  isVisible: boolean;
  onToggleVisibility: () => void;
  onBlur: () => void;
  onChange: (value: string) => void;
}

function PasswordFieldInput({
  id,
  label,
  placeholder,
  autoComplete,
  value,
  errorMessage,
  isVisible,
  onToggleVisibility,
  onBlur,
  onChange,
}: PasswordFieldInputProps) {
  const labelLower = label.toLowerCase();

  return (
    <div className="space-y-1.5">
      <label htmlFor={id} className="block text-xs font-medium text-slate-600">
        {label} <span className="text-red-500">*</span>
      </label>
      <div className="relative">
        <input
          id={id}
          name={id}
          type={isVisible ? 'text' : 'password'}
          autoComplete={autoComplete}
          aria-invalid={Boolean(errorMessage)}
          value={value}
          onBlur={onBlur}
          onChange={(event) => {
            onChange(event.target.value);
          }}
          placeholder={placeholder}
          className={`h-10 w-full rounded-lg border bg-white pr-10 pl-3.5 text-sm text-slate-900 transition placeholder:text-slate-400 focus:outline-none ${
            errorMessage
              ? 'border-red-400 focus:border-red-500'
              : 'border-slate-200 focus:border-slate-900'
          }`}
        />
        <button
          type="button"
          aria-label={isVisible ? `Hide ${labelLower}` : `Show ${labelLower}`}
          onClick={onToggleVisibility}
          className="absolute top-1/2 right-2.5 inline-flex h-7 w-7 -translate-y-1/2 cursor-pointer items-center justify-center rounded text-slate-600 transition hover:text-slate-900"
        >
          {isVisible ? (
            <EyeOff className="h-4 w-4" aria-hidden="true" />
          ) : (
            <Eye className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
      </div>
      {errorMessage && <p className="text-xs text-red-600">{errorMessage}</p>}
    </div>
  );
}

export function ChangePasswordForm() {
  const navigate = useNavigate();
  const [visibility, setVisibility] = useState({
    old_password: false,
    new_password: false,
    confirm_password: false,
  });

  const resetFormAndVisibility = (resetFn: () => void) => {
    resetFn();
    setVisibility({
      old_password: false,
      new_password: false,
      confirm_password: false,
    });
  };

  const form = useForm({
    defaultValues: DEFAULT_PASSWORD_VALUES,
    validationLogic: revalidateLogic(),
    validators: {
      onDynamic: changePasswordSchema,
    },
    onSubmit: async ({ value }) => {
      try {
        const result = await changeAdminPassword({
          old_password: value.old_password,
          new_password: value.new_password,
        });
        resetFormAndVisibility(() => {
          form.reset();
        });
        toast.success(result.message);
      } catch (err: unknown) {
        if (err instanceof ApiError && err.status === 401) {
          toast.error(err.message || 'Session expired. Please sign in again.');
          void navigate({ to: '/login' });
          return;
        }
        const message = err instanceof Error ? err.message : 'Failed to change password.';
        toast.error(message);
      }
    },
  });

  return (
    <form
      onSubmit={(event) => {
        event.preventDefault();
        event.stopPropagation();
        void form.handleSubmit();
      }}
      noValidate
      className="max-w-xl rounded-2xl border border-slate-200 bg-white p-6 sm:p-8"
    >
      <div className="border-b border-slate-200 pb-4">
        <h2 className="text-lg font-semibold text-slate-900">Change Password</h2>
        <p className="mt-1 text-xs text-slate-500">
          Changing your password logs out all other sessions while keeping this session active.
        </p>
      </div>

      <div className="mt-5 space-y-5">
        <form.Field name="old_password" validators={{ onBlur: oldPasswordFieldSchema }}>
          {(field) => (
            <PasswordFieldInput
              id={field.name}
              label="Current Password"
              placeholder="Enter current password"
              autoComplete="current-password"
              value={field.state.value}
              errorMessage={getFirstFieldError(field.state.meta.errors)}
              isVisible={visibility.old_password}
              onToggleVisibility={() => {
                setVisibility((prev) => ({ ...prev, old_password: !prev.old_password }));
              }}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>

        <form.Field name="new_password" validators={{ onBlur: newPasswordFieldSchema }}>
          {(field) => (
            <PasswordFieldInput
              id={field.name}
              label="New Password"
              placeholder="At least 8 characters"
              autoComplete="new-password"
              value={field.state.value}
              errorMessage={getFirstFieldError(field.state.meta.errors)}
              isVisible={visibility.new_password}
              onToggleVisibility={() => {
                setVisibility((prev) => ({ ...prev, new_password: !prev.new_password }));
              }}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>

        <form.Field name="confirm_password" validators={{ onBlur: confirmPasswordFieldSchema }}>
          {(field) => (
            <PasswordFieldInput
              id={field.name}
              label="Confirm New Password"
              placeholder="Re-enter new password"
              autoComplete="new-password"
              value={field.state.value}
              errorMessage={getFirstFieldError(field.state.meta.errors)}
              isVisible={visibility.confirm_password}
              onToggleVisibility={() => {
                setVisibility((prev) => ({ ...prev, confirm_password: !prev.confirm_password }));
              }}
              onBlur={field.handleBlur}
              onChange={field.handleChange}
            />
          )}
        </form.Field>
      </div>

      <form.Subscribe selector={(state) => state.isSubmitting}>
        {(isSubmitting) => (
          <div className="mt-7 flex items-center justify-end gap-3">
            <button
              type="button"
              disabled={isSubmitting}
              onClick={() => {
                resetFormAndVisibility(() => {
                  form.reset();
                });
              }}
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
              {isSubmitting ? 'Updating...' : 'Update Password'}
            </button>
          </div>
        )}
      </form.Subscribe>
    </form>
  );
}
