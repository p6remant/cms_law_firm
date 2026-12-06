import { z } from 'zod';

export const GENDER_OPTIONS = ['Male', 'Female', 'Other'] as const;
export const MAX_PROFILE_IMAGE_BYTES = 5 * 1024 * 1024;

const ACCEPTED_IMAGE_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png']);
const ACCEPTED_IMAGE_EXTENSION_PATTERN = /\.(jpe?g|png)$/i;
const FULL_NAME_PATTERN = /^[\p{L}\p{M}\s.'-]+$/u;
const PHONE_CHARS_PATTERN = /^\+?[0-9\s\-().]+$/;

export const loginSchema = z.object({
  email: z.email('Please enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

export const profileImageFileSchema = z
  .custom<File>((value) => value instanceof File, {
    message: 'Please select a valid image file',
  })
  .refine((file) => file.size > 0, {
    message: 'Selected image file is empty',
  })
  .refine(
    (file) =>
      ACCEPTED_IMAGE_MIME_TYPES.has(file.type.toLowerCase()) ||
      ACCEPTED_IMAGE_EXTENSION_PATTERN.test(file.name),
    {
      message: 'Accepted formats are JPG and PNG',
    }
  )
  .refine((file) => file.size <= MAX_PROFILE_IMAGE_BYTES, {
    message: 'Profile picture must be 5 MB or smaller',
  });

export const fullNameFieldSchema = z
  .string()
  .trim()
  .min(2, 'Full name must be at least 2 characters')
  .max(100, 'Full name must be 100 characters or fewer')
  .refine(
    (val) => FULL_NAME_PATTERN.test(val),
    'Full name can only contain letters, spaces, apostrophes, periods, and hyphens'
  );

export const phoneFieldSchema = z
  .string()
  .trim()
  .refine(
    (val) => val.length === 0 || PHONE_CHARS_PATTERN.test(val),
    'Phone number contains invalid characters'
  )
  .refine((val) => {
    if (val.length === 0) {
      return true;
    }
    const digitCount = val.replace(/\D/g, '').length;
    return digitCount >= 7 && digitCount <= 15;
  }, 'Phone number must contain between 7 and 15 digits');

export const genderFieldSchema = z.string().trim().max(30, 'Gender must be 30 characters or fewer');

export const updateProfileSchema = z.object({
  full_name: fullNameFieldSchema,
  phone: phoneFieldSchema,
  gender: genderFieldSchema,
});

export type UpdateProfileFormValues = z.infer<typeof updateProfileSchema>;

export const oldPasswordFieldSchema = z.string().min(1, 'Current password is required');

export const newPasswordFieldSchema = z
  .string()
  .min(8, 'New password must be at least 8 characters')
  .max(128, 'New password must be 128 characters or fewer')
  .refine((val) => !/^\s|\s$/.test(val), 'New password cannot start or end with spaces')
  .refine((val) => !/^\d+$/.test(val), 'New password cannot be entirely numeric');

export const confirmPasswordFieldSchema = z.string().min(1, 'Please confirm your new password');

export const changePasswordSchema = z
  .object({
    old_password: oldPasswordFieldSchema,
    new_password: newPasswordFieldSchema,
    confirm_password: confirmPasswordFieldSchema,
  })
  .refine((values) => values.new_password !== values.old_password, {
    path: ['new_password'],
    message: 'New password must be different from your current password',
  })
  .refine((values) => values.new_password === values.confirm_password, {
    path: ['confirm_password'],
    message: 'Passwords do not match',
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;

export function getFirstFieldError(errors: readonly unknown[]): string | null {
  for (const error of errors) {
    if (typeof error === 'string' && error.trim()) {
      return error;
    }
    if (typeof error === 'object' && error !== null && 'message' in error) {
      const candidate = error.message;
      if (typeof candidate === 'string' && candidate.trim()) {
        return candidate.trim();
      }
    }
  }
  return null;
}
